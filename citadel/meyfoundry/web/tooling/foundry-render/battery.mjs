#!/usr/bin/env node
/**
 * foundry:battery — the one-command Phase F gate. Runs typecheck,
 * vitest, catalog floor, primitives grep-audit, full views +
 * close-ups + contact sheet + female parity + legacy renders +
 * poster frame for a target character, then writes a
 * machine-readable JSON report (booleans/numbers/paths only — the
 * coordinating agent gates on this, it cannot read images).
 * Exits non-zero on ANY failure.
 *
 *   npm run foundry:battery -- --character <slug> [--port NNNN]
 * Report: shots/battery/<character>-<ts>/report.json
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const citadelRoot = join(appDir, "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const character = opt("--character", "god-emperor");
let port = opt("--port", process.env.FOUNDRY_PORT);
if (!port) {
  const pkg = JSON.parse(await readFile(join(appDir, "package.json"), "utf8"));
  port = pkg.scripts?.dev?.match(/--port\s+(\d+)/)?.[1] ?? "3129";
}
const iter = opt("--iter") ?? new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);
const outDir = join(appDir, "shots", "battery", `${character}-${iter}`);
await mkdir(outDir, { recursive: true });

const report = {
  schemaVersion: 1,
  ts: new Date().toISOString(),
  character,
  iter,
  port: Number(port),
  floor: { catalogMin: 314 },
  steps: {},
  pass: false,
};
const started = Date.now();
function step(name, data) {
  report.steps[name] = data;
  console.log(`${data.pass ? "PASS" : "FAIL"} ${name} (${data.durationMs}ms)`);
}
function run(cmd, cmdArgs, cwd) {
  const t0 = Date.now();
  const r = spawnSync(cmd, cmdArgs, { cwd, encoding: "utf8", timeout: 900000, shell: false });
  const out = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  return { exitCode: r.status ?? -1, durationMs: Date.now() - t0, tail: out.trim().split("\n").slice(-12), raw: out };
}

// ---- 1. typecheck -------------------------------------------------------
{
  const r = run("npm", ["run", "--silent", "typecheck"], appDir);
  step("typecheck", { pass: r.exitCode === 0, exitCode: r.exitCode, durationMs: r.durationMs, tail: r.tail });
}

// ---- 2. vitest ----------------------------------------------------------
{
  const r = run("npm", ["test", "--silent"], appDir);
  const passed = /Tests\s+(\d+) passed/.exec(r.raw)?.[1];
  const failed = /Tests\s+(\d+) failed/.exec(r.raw)?.[1];
  const files = /Test Files\s+(\d+) passed/.exec(r.raw)?.[1];
  step("vitest", {
    pass: r.exitCode === 0,
    exitCode: r.exitCode,
    durationMs: r.durationMs,
    testFilesPassed: files ? Number(files) : null,
    testsPassed: passed ? Number(passed) : null,
    testsFailed: failed ? Number(failed) : 0,
    tail: r.tail,
  });
}

// ---- 3. catalog floor (pin the C2 count: shrinkage fails) ---------------
{
  const pieces = readFileSync(join(appDir, "src/lib/pieces.ts"), "utf8");
  const catalog = readFileSync(join(appDir, "src/foundry/catalog.ts"), "utf8");
  const pieceIds = (pieces.match(/\bid: "/g) ?? []).length;
  const modularTuples = (catalog.match(/^\s*\["/gm) ?? []).length;
  const catalogIds = (catalog.match(/id: "/g) ?? []).length;
  const count = pieceIds + modularTuples + catalogIds;
  step("catalogFloor", {
    pass: count >= report.floor.catalogMin,
    count,
    floor: report.floor.catalogMin,
    breakdown: { pieces: pieceIds, modularTuples, catalogLiteralIds: catalogIds },
    durationMs: 0,
  });
}

// ---- 4. primitives grep-audit (mirrors audit.test.ts rule) --------------
{
  const FORBIDDEN = ["SphereGeometry", "BoxGeometry", "CylinderGeometry", "PlaneGeometry", "CircleGeometry", "ConeGeometry", "TorusGeometry", "CapsuleGeometry", "LatheGeometry"];
  const PATTERN = new RegExp(`\\b(${FORBIDDEN.join("|")}|${FORBIDDEN.map((n) => n[0].toLowerCase() + n.slice(1)).join("|")})\\b`);
  const WHITELIST = new Set(["foundry/sculpt.ts", "foundry/cloth.ts", "foundry/props.ts"]);
  const srcRoot = join(appDir, "src");
  const collect = (dir, out = []) => {
    if (!existsSync(dir)) return out;
    for (const e of readdirSync(dir)) {
      const full = join(dir, e);
      if (statSync(full).isDirectory()) { if (e !== "test") collect(full, out); }
      else if (/\.tsx?$/.test(e)) out.push(full);
    }
    return out;
  };
  const files = [...collect(join(srcRoot, "components")), ...collect(join(srcRoot, "foundry")), ...collect(join(srcRoot, "app"))]
    .filter((f) => !WHITELIST.has(relative(srcRoot, f)) && !f.endsWith("external.d.ts"));
  const violations = [];
  for (const f of files) {
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      if (PATTERN.test(line)) violations.push(`${relative(srcRoot, f)}:${i + 1}: ${line.trim()}`);
    });
  }
  step("grepAudit", { pass: violations.length === 0, violations, filesScanned: files.length, durationMs: 0 });
}

// ---- 5. browser renders --------------------------------------------------
function pngSize(buf) {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
async function shoot(page, url, file) {
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => window.__foundryReady, null, { timeout: 90000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: file });
  const buf = await readFile(file);
  const size = pngSize(buf);
  return { path: file, bytes: buf.length, ok: !!size && buf.length > 5000, width: size?.width ?? null, height: size?.height ?? null };
}
const renderShots = [];
let browserErr = null;
const browser = await chromium.launch({ args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const shotsDir = join(outDir, "renders");
  await mkdir(shotsDir, { recursive: true });
  const plan = [
    ...["front", "side", "back", "three-quarter"].map((a) => ({ character, angle: a, tag: "views" })),
    ...["head-closeup", "torso-closeup", "hand-closeup"].map((a) => ({ character, angle: a, tag: "closeup" })),
    { character: "scratch-c2f", angle: "front", tag: "femaleParity" },
    { character: "scratch-c2f", angle: "three-quarter", tag: "femaleParity" },
    { character: "eyestar", angle: "front", tag: "legacy" },
    { character: "smoke-hero", angle: "front", tag: "legacy" },
  ];
  for (const s of plan) {
    const file = join(shotsDir, s.tag === "views" || s.tag === "closeup" ? `${s.tag}-${s.angle}.png` : `${s.tag}-${s.character}-${s.angle}.png`);
    const url = `http://localhost:${port}/render?character=${encodeURIComponent(s.character)}&angle=${encodeURIComponent(s.angle)}`;
    const shot = await shoot(page, url, file);
    renderShots.push({ ...s, ...shot, relPath: relative(appDir, file) });
    console.log(`  ${shot.ok ? "✓" : "✗"} ${s.character}/${s.angle} -> ${relative(appDir, file)} (${shot.bytes}B)`);
  }
  // contact sheet from the main views
  const cells = [];
  for (const a of ["front", "side", "back", "three-quarter"]) {
    const f = join(shotsDir, `views-${a}.png`);
    cells.push(readFileSync(f).toString("base64"));
  }
  const sheet = await ctx.newPage();
  await sheet.setViewportSize({ width: 1024, height: 1080 });
  await sheet.setContent(`<style>body{margin:0;background:#111;display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:8px}figure{margin:0}img{width:100%;display:block}figcaption{color:#eee;font:14px sans-serif;text-align:center;padding:4px}</style>${cells.map((b, i) => `<figure><img src="data:image/png;base64,${b}"><figcaption>${["front", "side", "back", "three-quarter"][i]}</figcaption></figure>`).join("")}`);
  await sheet.waitForTimeout(300);
  await sheet.screenshot({ path: join(shotsDir, "contact-sheet.png") });
  await sheet.close();
  const cs = await readFile(join(shotsDir, "contact-sheet.png"));
  renderShots.push({ character, angle: "contact-sheet", tag: "views", path: join(shotsDir, "contact-sheet.png"), relPath: relative(appDir, join(shotsDir, "contact-sheet.png")), bytes: cs.length, ok: !!pngSize(cs) });
  await ctx.close();

  // poster frame (4:5, DPR 2)
  const pctx = await browser.newContext({ viewport: { width: 1000, height: 1250 }, deviceScaleFactor: 2 });
  const ppage = await pctx.newPage();
  const posterFile = join(outDir, "poster", "poster.png");
  await mkdir(join(outDir, "poster"), { recursive: true });
  const pshot = await shoot(ppage, `http://localhost:${port}/poster?character=${encodeURIComponent(character)}&bg=earth`, posterFile);
  const posterSignal = await ppage.evaluate(() => window.__foundryPoster ?? null);
  renderShots.push({ character, angle: "poster", tag: "poster", ...pshot, relPath: relative(appDir, posterFile), posterSignal });
  await pctx.close();
} catch (e) {
  browserErr = String(e).slice(0, 500);
  console.error(`FAIL renders: ${browserErr}`);
} finally {
  await browser.close();
}
{
  const byTag = (t) => renderShots.filter((s) => s.tag === t);
  const allOk = (t) => byTag(t).length > 0 && byTag(t).every((s) => s.ok);
  const posterShot = byTag("poster")[0];
  step("renders", {
    pass: !browserErr && allOk("views") && allOk("closeup"),
    durationMs: 0,
    error: browserErr,
    shots: renderShots,
  });
  step("femaleParity", { pass: allOk("femaleParity"), durationMs: 0, shots: byTag("femaleParity") });
  step("legacy", { pass: allOk("legacy"), durationMs: 0, shots: byTag("legacy") });
  step("poster", {
    pass: !!posterShot?.ok && posterShot.width === 2000 && posterShot.height === 2500 && posterShot.posterSignal?.toneMapping === "AgX",
    durationMs: 0,
    path: posterShot?.relPath ?? null,
    width: posterShot?.width ?? null,
    height: posterShot?.height ?? null,
    expectWidth: 2000,
    expectHeight: 2500,
    posterSignal: posterShot?.posterSignal ?? null,
  });
}

// ---- 6. pixel-diff ADVISORY (nextgen-2 T4.2; never a hard gate) ----
// Render vs best-so-far baseline (shots/<character>/baseline/front.png;
// first run establishes it), plus reference mean-colour delta. Numbers
// only — the vision read stays the gate (Research B §6.3).
{
  const t0 = Date.now();
  const advisory = { advisory: true, pass: true, durationMs: 0, diffPct: null, baseline: null, referenceColorDelta: null };
  try {
    const front = renderShots.find((s) => s.tag === "views" && s.angle === "front");
    if (front?.path && existsSync(front.path)) {
      const baselineDir = join(appDir, "shots", character, "baseline");
      const baselineFile = join(baselineDir, "front.png");
      const size = 256;
      const rawOf = async (file) => {
        const { data, info } = await sharp(file).resize(size, size, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
        return { data, channels: info.channels };
      };
      const cur = await rawOf(front.path);
      if (existsSync(baselineFile)) {
        const base = await rawOf(baselineFile);
        let diff = 0;
        const px = size * size;
        for (let i = 0; i < px; i++) {
          const dr = Math.abs(cur.data[i * cur.channels] - base.data[i * base.channels]);
          const dg = Math.abs(cur.data[i * cur.channels + 1] - base.data[i * base.channels + 1]);
          const db = Math.abs(cur.data[i * cur.channels + 2] - base.data[i * base.channels + 2]);
          if (Math.max(dr, dg, db) > 12) diff++;
        }
        advisory.diffPct = +((diff / px) * 100).toFixed(3);
        advisory.baseline = baselineFile;
      } else {
        await mkdir(baselineDir, { recursive: true });
        await writeFile(baselineFile, await readFile(front.path));
        advisory.baseline = baselineFile;
        advisory.note = "baseline established this run (no diff)";
      }
      const refFile = join(appDir, "characters", character, "reference.jpg");
      if (existsSync(refFile)) {
        const ref = await rawOf(refFile);
        const mean = (raw) => {
          let r = 0, g = 0, b = 0;
          const n = size * size;
          for (let i = 0; i < n; i++) {
            r += raw.data[i * raw.channels]; g += raw.data[i * raw.channels + 1]; b += raw.data[i * raw.channels + 2];
          }
          return [r / n, g / n, b / n];
        };
        const mc = mean(cur), mr = mean(ref);
        advisory.referenceColorDelta = +(((Math.abs(mc[0] - mr[0]) + Math.abs(mc[1] - mr[1]) + Math.abs(mc[2] - mr[2])) / 3)).toFixed(2);
      }
    }
  } catch (e) {
    advisory.error = String(e).slice(0, 300);
  }
  advisory.durationMs = Date.now() - t0;
  step("pixelDiffAdvisory", advisory);
}

report.pass = Object.values(report.steps).every((s) => s.pass);
report.totalDurationMs = Date.now() - started;
await writeFile(join(outDir, "report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(`\n=== BATTERY ${report.pass ? "PASS" : "FAIL"} — ${report.steps.vitest?.testsPassed ?? "?"}/${report.steps.vitest?.testsPassed + (report.steps.vitest?.testsFailed ?? 0) || "?"} tests, catalog ${report.steps.catalogFloor?.count}, report: ${join(outDir, "report.json")} (${report.totalDurationMs}ms) ===`);
process.exit(report.pass ? 0 : 1);
