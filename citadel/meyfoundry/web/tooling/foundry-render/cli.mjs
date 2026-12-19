#!/usr/bin/env node
/**
 * foundry-render — deterministic multi-angle screenshots of a character.
 * App tooling (NOT agent-run verification): shots/<character>/<iter>/*.png + manifest.
 *
 * SYSTEM-FIXES F2: this is now a THIN SNAPSHOT CLIENT against the
 * persistent foundry-renderd daemon (tooling/foundry-render/renderd.mjs,
 * localhost:3131): warm page, in-page state fetch, in-page angle
 * switch, fresh ready-signal, screenshot — ZERO navigation in steady
 * state. If the daemon is down it is started detached, waited warm,
 * and LEFT RUNNING (standing law). The legacy cold-boot-per-angle
 * path remains only as `--cold` / last-resort fallback.
 *
 *   npm run foundry:render -- --character stock-hero [--iter 004]
 *       [--angles front,side,back,three-quarter] [--port 3129] [--out DIR]
 *   npm run foundry:render -- --character <slug> --loop-scoped --region torso
 *       # loop law harness: front + attacked-region close-up only (≤90s)
 */
import { spawn } from "node:child_process";
import { mkdir, open, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const renderdPath = join(appDir, "tooling", "foundry-render", "renderd.mjs");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const character = opt("--character", "stock-hero");
// Part studio (nextgen-2 T2): --part <recipeId> isolates one recipe;
// --ghost renders the rest-pose body at 15% (seating fit); --flat
// renders the emblem artwork itself front-on before seating.
const part = opt("--part");
const ghost = args.includes("--ghost");
const flat = args.includes("--flat");
const studio = { part: part ?? null, ghost, flat };
const defaultAngles = flat
  ? "flat"
  : ghost
    ? "front,torso-closeup,three-quarter"
    : part
      ? "front,back,three-quarter,top,torso-closeup"
      : "front,side,back,three-quarter";
// --closeup: deterministic part close-ups (generation-method evidence)
let angles = args.includes("--closeup") && !args.includes("--angles")
  ? ["head-closeup", "torso-closeup", "hand-closeup"]
  : opt("--angles", defaultAngles)
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
// Loop-scoped capture (F2.5): front + attacked-region close-up ONLY.
// Full view set + vitest happen at round end (battery).
const loopScoped = args.includes("--loop-scoped");
const regionRaw = (opt("--region", "torso") || "torso").toLowerCase();
const REGION_CLOSEUP = {
  head: "head-closeup",
  torso: "torso-closeup",
  hand: "hand-closeup",
  "head-closeup": "head-closeup",
  "torso-closeup": "torso-closeup",
  "hand-closeup": "hand-closeup",
};
let regionNote = null;
if (loopScoped) {
  const closeup = REGION_CLOSEUP[regionRaw];
  if (closeup) {
    angles = ["front", closeup];
  } else {
    angles = ["front"];
    regionNote = `region "${regionRaw}" has no close-up angle; front full-view is the evidence`;
  }
}
const iter =
  opt("--iter") ??
  new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);

// Port: explicit flag > env > the app's dev script (--port NNNN).
let port = opt("--port", process.env.FOUNDRY_PORT);
if (!port) {
  const pkg = JSON.parse(
    await readFile(join(appDir, "package.json"), "utf8"),
  );
  port = pkg.scripts?.dev?.match(/--port\s+(\d+)/)?.[1] ?? "3129";
}
const renderdPort = Number(opt("--renderd-port", process.env.FOUNDRY_RENDERD_PORT ?? "3131"));

const outDir =
  opt("--out") ??
  (part
    ? join(appDir, "shots", character, `part-${part}`, iter)
    : join(appDir, "shots", character, iter));
await mkdir(outDir, { recursive: true });

const debugPose = args.includes("--debugPose");
const tStart = Date.now();
const timingsMs = { perAngle: {}, total: null };
let mode = "warm";
let daemonInfo = null;
let poseDebug = null;
let studioProbes = null;

async function renderdHealth() {
  try {
    const res = await fetch(`http://127.0.0.1:${renderdPort}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function ensureDaemon() {
  let h = await renderdHealth();
  if (h?.warm) return h;
  // Down (or still booting): start detached and LEAVE RUNNING.
  const stateDir = join(appDir, "shots", ".renderd");
  await mkdir(stateDir, { recursive: true });
  const logHandle = await open(join(stateDir, "renderd.log"), "a");
  const child = spawn(process.execPath, [renderdPath, "--port", String(renderdPort), "--dev-port", String(port)], {
    cwd: appDir,
    detached: true,
    stdio: ["ignore", logHandle.fd, logHandle.fd],
  });
  child.unref();
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    h = await renderdHealth();
    if (h?.warm) return h;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`foundry-renderd did not warm within 180s on :${renderdPort}`);
}

async function shootWarm() {
  daemonInfo = await ensureDaemon();
  const body = {
    character,
    angles,
    studio,
    debugPose,
    devPort: Number(port),
  };
  const res = await fetch(`http://127.0.0.1:${renderdPort}/snapshot`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(600000),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(`renderd snapshot failed: ${data.error ?? res.status}`);
  for (const shot of data.shots) {
    const file = join(outDir, `${shot.angle}.png`);
    await writeFile(file, Buffer.from(shot.pngB64, "base64"));
    timingsMs.perAngle[shot.angle] = shot.ms;
    console.log(`✓ ${file} (${shot.ms}ms)`);
  }
  poseDebug = data.poseDebug ?? null;
  studioProbes = data.studioProbes ?? null;
  daemonInfo = { ...daemonInfo, bakeStats: data.bakeStats ?? null, snapshotsAfter: data.snapshots ?? null };
}

// Legacy cold path (fallback only): fresh Chromium, goto per angle.
async function shootCold() {
  const { chromium } = await import("playwright");
  const studioQuery =
    (part ? `&part=${encodeURIComponent(part)}` : "") +
    (ghost ? "&ghost=1" : "") +
    (flat ? "&flat=1" : "");
  const browser = await chromium.launch({
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 1024 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    for (const angle of angles) {
      const a0 = Date.now();
      const url = `http://localhost:${port}/render?character=${encodeURIComponent(character)}&angle=${encodeURIComponent(angle)}${debugPose ? "&debugPose=1" : ""}${studioQuery}`;
      await page.goto(url, { waitUntil: "load", timeout: 60000 });
      await page.waitForFunction(() => window.__foundryReady, null, {
        timeout: 60000,
      });
      if (debugPose && !poseDebug) {
        poseDebug = await page.evaluate(() => window.__foundryPoseDebug ?? null);
      }
      await page.waitForTimeout(250);
      const file = join(outDir, `${angle}.png`);
      await page.screenshot({ path: file });
      timingsMs.perAngle[angle] = Date.now() - a0;
      console.log(`✓ ${file} (${timingsMs.perAngle[angle]}ms, cold)`);
    }
    if (part || ghost || flat) {
      try {
        await page.waitForFunction(() => window.__foundryStudio != null, null, { timeout: 10000 });
      } catch {
        /* fall through */
      }
      studioProbes = await page.evaluate(() => ({
        studio: window.__foundryStudio ?? null,
        decalProbes: window.__foundryDecalProbes ?? [],
        hairProbe: window.__foundryStudio?.hairProbe ?? null,
      }));
    }
    await context.close();
  } finally {
    await browser.close();
  }
}

if (args.includes("--cold")) {
  mode = "cold-forced";
  await shootCold();
} else {
  try {
    await shootWarm();
  } catch (e) {
    console.error(`warm snapshot failed (${String(e).slice(0, 300)}) — falling back to cold path`);
    mode = "cold-fallback";
    await shootCold();
  }
}

if (debugPose && poseDebug) {
  const dbgFile = join(outDir, "pose-debug.json");
  await writeFile(dbgFile, JSON.stringify(poseDebug, null, 2) + "\n");
  console.log(`✓ ${dbgFile}`);
}

// --contactSheet (or --closeup / --loop-scoped): one labelled grid PNG
// for single-read diffs. Composed in Node (sharp) — no browser needed.
if (args.includes("--contactSheet") || args.includes("--closeup") || loopScoped) {
  const cellW = 512, labelH = 30, cols = Math.min(2, angles.length);
  const rows = Math.ceil(angles.length / cols);
  const W = cols * cellW + (cols + 1) * 8;
  const H = rows * (cellW + labelH) + (rows + 1) * 8;
  const composites = [];
  for (let i = 0; i < angles.length; i++) {
    const angle = angles[i];
    const r = Math.floor(i / cols), c = i % cols;
    const left = 8 + c * (cellW + 8), top = 8 + r * (cellW + labelH + 8);
    const cell = await sharp(join(outDir, `${angle}.png`)).resize(cellW, cellW).png().toBuffer();
    composites.push({ input: cell, left, top });
    const label = `<svg width="${cellW}" height="${labelH}"><rect width="100%" height="100%" fill="#111111"/><text x="50%" y="20" fill="#eeeeee" font-family="sans-serif" font-size="15" text-anchor="middle">${angle}</text></svg>`;
    composites.push({ input: Buffer.from(label), left, top: top + cellW });
  }
  const file = join(outDir, "contact-sheet.png");
  await sharp({ create: { width: W, height: H, channels: 3, background: "#111111" } })
    .composite(composites)
    .png()
    .toFile(file);
  console.log(`✓ ${file}`);
}

// Part-studio numeric evidence (T2): decal probes + scenario gates.
if (part || ghost || flat) {
  let scenario = null;
  if (part) {
    try {
      const raw = await readFile(join(appDir, "part-scenarios", `${part}.json`), "utf8");
      scenario = JSON.parse(raw);
    } catch {
      scenario = null;
    }
  }
  const gates = scenario?.gates ?? null;
  const probe =
    studioProbes?.decalProbes?.[studioProbes.decalProbes.length - 1] ??
    studioProbes?.studio?.hairProbe ??
    studioProbes?.hairProbe ??
    null;
  let gatesPass = null;
  if (gates && probe) {
    gatesPass = Object.entries(gates).every(([k, v]) => {
      const actual = Math.abs(probe[k] ?? Infinity);
      return typeof v === "number" && actual <= v;
    });
  }
  const studioFile = join(outDir, "studio.json");
  await writeFile(
    studioFile,
    JSON.stringify({ character, part, ghost, flat, scenario, probe, gatesPass, decalProbes: studioProbes?.decalProbes ?? [], studio: studioProbes?.studio ?? null }, null, 2) + "\n",
  );
  console.log(`✓ ${studioFile} gatesPass=${gatesPass}`);
}

timingsMs.total = Date.now() - tStart;
const manifest = {
  character,
  iter,
  angles,
  port: Number(port),
  debugPose,
  part: part ?? null,
  ghost,
  flat,
  loopScoped,
  region: loopScoped ? regionRaw : null,
  regionNote,
  mode,
  daemon: daemonInfo ? { port: renderdPort, pid: daemonInfo.pid ?? null, bootMs: daemonInfo.bootMs ?? null, bakeStats: daemonInfo.bakeStats ?? null } : null,
  timingsMs,
  ts: new Date().toISOString(),
};
await writeFile(
  join(outDir, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(`✓ ${join(outDir, "manifest.json")} — ${mode}, ${timingsMs.total}ms total`);
