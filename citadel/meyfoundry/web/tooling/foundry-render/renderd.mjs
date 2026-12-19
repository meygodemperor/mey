#!/usr/bin/env node
/**
 * foundry-renderd — persistent warm render daemon (SYSTEM-FIXES F2).
 *
 * Owner law: "The app shouldn't be cold booted at all... running all
 * the time... just a script to take a snapshot." This daemon boots
 * headless Chromium ONCE, keeps a /render page loaded indefinitely,
 * and answers snapshot requests over local HTTP:
 *
 *   POST /snapshot {character, angles[], studio?, debugPose?, devPort?}
 *     -> in-page state fetch (existing character API, NO reload) ->
 *        in-page angle switch (React state, no navigation) ->
 *        fresh ready-signal -> screenshot. ZERO navigation in
 *        steady state (a devPort change re-boots the page once).
 *   GET  /health   -> {ok, warm, pid, uptimeMs, bootMs, devPort, ...}
 *   POST /shutdown -> graceful exit (tests / measured restarts only;
 *                     normal operation leaves the daemon running)
 *
 *   node tooling/foundry-render/renderd.mjs [--port 3131] [--dev-port 3129]
 *   npm run foundry:renderd
 *
 * foundry:render (cli.mjs) is the thin client: it health-checks this
 * daemon, spawns it detached if down, waits warm, and snapshots.
 */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const DAEMON_PORT = Number(opt("--port", process.env.FOUNDRY_RENDERD_PORT ?? "3131"));
let devPort = opt("--dev-port", process.env.FOUNDRY_PORT ?? "3129");

const stateDir = join(appDir, "shots", ".renderd");
const pidFile = join(stateDir, "renderd.json");
const startedAt = Date.now();
let bootMs = null;
let warm = false;
let browser = null;
let page = null;
let current = null; // {character, angle}
let snapshots = 0;
let lastSnapshotMs = null;
let queue = Promise.resolve(); // single-flight: one page, serialize

/**
 * Manual ready polling (measured: Playwright waitForFunction delivered
 * a predicate that was true in-page in ~1s some 15s late — its
 * injected polling machinery loses against this page's workload).
 * A `page.evaluate` round-trip here is ~50ms, so poll directly.
 */
async function pollUntil(fn, arg, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const v = await page.evaluate(fn, arg).catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`renderd: timed out waiting for ${label}`);
}

async function bootPage(character = "superman", angle = "front") {
  const url = `http://localhost:${devPort}/render?character=${encodeURIComponent(character)}&angle=${encodeURIComponent(angle)}&debugPose=1`;
  await page.goto(url, { waitUntil: "load", timeout: 120000 });
  await pollUntil(() => typeof window.__foundryWarmSet === "function", null, 120000, "warm bridge");
  await pollUntil(() => window.__foundryReady ?? null, null, 120000, "first ready");
  current = { character, angle };
}

async function startBrowser() {
  const t0 = Date.now();
  browser = await chromium.launch({ args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
  const context = await browser.newContext({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  page = await context.newPage();
  await bootPage();
  bootMs = Date.now() - t0;
  warm = true;
  console.log(`[renderd] warm in ${bootMs}ms (devPort=${devPort}, daemonPort=${DAEMON_PORT}, pid=${process.pid})`);
}

async function snapshotOne(req, angle) {
  const t0 = Date.now();
  const character = req.character;
  const studio = {
    part: req.studio?.part ?? null,
    ghost: req.studio?.ghost ?? false,
    flat: req.studio?.flat ?? false,
  };
  // Clear stale ready FIRST: the harness must never screenshot the
  // previous frame. ReadySignal re-fires with a fresh ts after the
  // switch (CharacterModel onReady on character change; the angle
  // dep alone re-fires it on angle-only switches).
  await page.evaluate(() => {
    window.__foundryReady = undefined;
  });
  const tSet0 = Date.now();
  const setResult = await page.evaluate(
    async (snap) => {
      await window.__foundryWarmSet(snap);
      return window.__foundryLastSwap ?? null;
    },
    { character, angle, studio, force: !!req.force },
  );
  const setMs = Date.now() - tSet0;
  const tReady0 = Date.now();
  await pollUntil(
    (a) => {
      const r = window.__foundryReady;
      return r && r.ts > a.t0 && r.angle === a.angle && r.character === a.character ? r : null;
    },
    { t0, angle, character },
    120000,
    `ready ${character}/${angle}`,
  );
  const readyMs = Date.now() - tReady0;
  await page.waitForTimeout(150);
  const tShot0 = Date.now();
  const buf = await page.screenshot();
  const shotMs = Date.now() - tShot0;
  const swapTimings = await page
    .evaluate(() => ({
      swap: window.__foundrySwapTimings ?? null,
      ready: window.__foundryReadyTimings ?? null,
      now: performance.now(),
      readyTs: window.__foundryReady?.ts ?? null,
      dateNow: Date.now(),
    }))
    .catch(() => null);
  console.log(`[renderd] ${character}/${angle} swap=${setResult} set=${setMs}ms readyWait=${readyMs}ms shot=${shotMs}ms inPage=${JSON.stringify(swapTimings)}`);
  current = { character, angle };
  snapshots++;
  const ms = Date.now() - t0;
  lastSnapshotMs = ms;
  return { angle, ms, pngB64: buf.toString("base64") };
}

async function handleSnapshot(body) {
  const character = body.character ?? "superman";
  const angles = Array.isArray(body.angles) && body.angles.length ? body.angles.map(String) : ["front"];
  if (body.devPort && String(body.devPort) !== String(devPort)) {
    devPort = String(body.devPort);
    await bootPage(character, angles[0]); // one boot navigation, then warm again
  }
  const shots = [];
  for (const angle of angles) shots.push(await snapshotOne({ ...body, character }, angle));
  const out = { shots, current, snapshots };
  if (body.debugPose) {
    out.poseDebug = await page.evaluate(() => window.__foundryPoseDebug ?? null);
  }
  if (body.studio?.part || body.studio?.ghost || body.studio?.flat) {
    try {
      await page.waitForFunction(() => window.__foundryStudio != null, null, { timeout: 10000 });
    } catch {
      /* fall through with whatever probes exist */
    }
    out.studioProbes = await page.evaluate(() => ({
      studio: window.__foundryStudio ?? null,
      decalProbes: window.__foundryDecalProbes ?? [],
      hairProbe: window.__foundryStudio?.hairProbe ?? null,
    }));
  }
  try {
    out.bakeStats = await page.evaluate(() => window.__foundryBakeStats?.() ?? null);
  } catch {
    out.bakeStats = null;
  }
  return out;
}

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (req.method === "GET" && url.pathname === "/health") {
    return json(res, 200, {
      ok: true,
      warm,
      pid: process.pid,
      uptimeMs: Date.now() - startedAt,
      bootMs,
      devPort: Number(devPort),
      daemonPort: DAEMON_PORT,
      current,
      snapshots,
      lastSnapshotMs,
    });
  }
  if (req.method === "POST" && url.pathname === "/shutdown") {
    json(res, 200, { ok: true, bye: true });
    setTimeout(async () => {
      try { await browser?.close(); } catch { /* already gone */ }
      process.exit(0);
    }, 50);
    return;
  }
  if (req.method === "POST" && url.pathname === "/snapshot") {
    let raw = "";
    req.on("data", (d) => { raw += d; });
    req.on("end", async () => {
      let body;
      try {
        body = JSON.parse(raw || "{}");
      } catch {
        return json(res, 400, { ok: false, error: "invalid json" });
      }
      // Serialize: a second snapshot waits for the first (one page).
      const run = queue.then(() => handleSnapshot(body));
      queue = run.catch(() => undefined);
      try {
        const out = await run;
        json(res, 200, { ok: true, ...out });
      } catch (e) {
        json(res, 500, { ok: false, error: String(e?.stack ?? e).slice(0, 1200) });
      }
    });
    return;
  }
  json(res, 404, { ok: false, error: "not found" });
});

process.on("SIGTERM", async () => {
  try { await browser?.close(); } catch { /* noop */ }
  process.exit(0);
});
process.on("SIGINT", async () => {
  try { await browser?.close(); } catch { /* noop */ }
  process.exit(0);
});

await mkdir(stateDir, { recursive: true }).catch(() => undefined);
await writeFile(pidFile, JSON.stringify({ pid: process.pid, port: DAEMON_PORT, devPort: Number(devPort), startedAt: new Date().toISOString() }) + "\n").catch(() => undefined);
server.listen(DAEMON_PORT, "127.0.0.1", async () => {
  console.log(`[renderd] listening http://127.0.0.1:${DAEMON_PORT} pid=${process.pid}`);
  try {
    await startBrowser();
  } catch (e) {
    console.error(`[renderd] boot failed: ${e?.stack ?? e}`);
    warm = false;
  }
});
