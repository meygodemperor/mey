#!/usr/bin/env node
/**
 * deploy-all.mjs — fleet-wide production deploys, MeyGateway-primary ONLY.
 *
 * Owner law (2026-12-19): broad prod deploys across all apps are run by
 * the MeyGateway primary session (the station networked with all apps).
 * Other OpenCode sessions must NOT mass-deploy; an app session deploys
 * only its own app and only on explicit owner say-so.
 *
 * Enforcement: this script refuses to run unless OPENCODE_SESSION_ID is
 * the MeyGateway primary session. If that primary is recreated, update
 * ALLOWED_SESSIONS below in the same change.
 *
 * Usage (from citadel/, background shell, >30s runs):
 *   node scripts/deploy-all.mjs [--only k1,k2] [--jobs 4] [--push]
 *                               [--allow-dirty] [--dry-run] [--all]
 *
 * Defaults: allowlist (scripts/prod-allowlist.txt) ∩ projects.tsv keys
 * except meychess (--all includes it when allowlisted),
 * 4 parallel deploys, clean-closure preflight (deploy law), per-app logs
 * in /tmp/opencode/deploy-all/<key>.log. --push pushes master first
 * (sanctioned flow: commits land locally, push rides the deploy).
 * --dry-run prints keys + closure dirtiness + unpushed count, deploys nothing.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED_SESSIONS = new Set([
  "ses_da8678e9dffe3acq9qj7ee1Lmo", // MeyGateway primary (/mey/AGENTS.md registry)
]);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."); // citadel/
const args = process.argv.slice(2);
const opt = (name) => args.includes(name);
const val = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const JOBS = Math.max(1, Math.min(13, Number(val("--jobs", "4")) || 4));
const DRY = opt("--dry-run");
const ALLOW_DIRTY = opt("--allow-dirty");
const PUSH = opt("--push");
const INCLUDE_CHESS = opt("--all");
const TIMEOUT_MS = Number(val("--timeout-min", "20")) * 60_000;

// --- MeyGateway-only gate -------------------------------------------------
const session = process.env.OPENCODE_SESSION_ID ?? "";
if (!ALLOWED_SESSIONS.has(session)) {
  console.error(
    `✖ deploy-all refused: fleet-wide prod deploys are MeyGateway-primary only (owner law).\n` +
      `  OPENCODE_SESSION_ID=${session || "(unset)"} is not an allowed session.\n` +
      `  App sessions deploy only their own app, only on explicit owner say-so.`,
  );
  process.exit(2);
}

// --- Registry --------------------------------------------------------------
const rows = readFileSync(join(ROOT, "scripts/projects.tsv"), "utf8")
  .split("\n")
  .filter((l) => l.trim() && !l.startsWith("#"))
  .map((l) => l.split("\t").map((c) => c.trim()))
  .filter((c) => c[0] && c[1] && c[2]);
const only = val("--only", "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
// Prod allowlist (owner law 2026-12-19): only listed keys may deploy to
// Vercel prod; the list grows only on the owner's express permission.
// scripts/deploy.sh enforces the same gate per single deploy.
const allowlist = new Set(
  readFileSync(join(ROOT, "scripts/prod-allowlist.txt"), "utf8")
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("#")),
);
const blockedOnly = only.filter((k) => !allowlist.has(k));
if (blockedOnly.length) {
  console.error(
    `✖ prod deploy blocked: ${blockedOnly.join(", ")} not on scripts/prod-allowlist.txt (allowlist-only prod; grows only on owner's express permission).`,
  );
  process.exit(2);
}
let selected = rows.filter((r) => allowlist.has(r[0]) && (INCLUDE_CHESS || r[0] !== "meychess"));
if (only.length) selected = rows.filter((r) => only.includes(r[0]));
const missing = only.filter((k) => !rows.some((r) => r[0] === k));
if (missing.length) {
  console.error(`✖ unknown key(s): ${missing.join(", ")}. Known: ${rows.map((r) => r[0]).join(", ")}`);
  process.exit(2);
}

// --- Preflight: closure dirtiness + unpushed commits ------------------------
function sh(cmd, argv, opts = {}) {
  const r = spawnSync(cmd, argv, { cwd: ROOT, encoding: "utf8", ...opts });
  return { status: r.status, out: (r.stdout ?? "") + (r.stderr ?? "") };
}
const dirtyByKey = new Map();
for (const [key, appRel] of selected) {
  const closure = sh("node", ["scripts/closure.mjs", appRel]).out
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const dirs = closure.length ? closure : [appRel];
  const st = sh("git", ["status", "--porcelain", "--", ...dirs]).out;
  dirtyByKey.set(key, st.split("\n").filter(Boolean));
}
const unpushed = sh("git", ["rev-list", "--count", "origin/master..HEAD"]).out.trim();

console.log(`▸ deploy-all: ${selected.map((r) => r[0]).join(", ")} (jobs=${JOBS})`);
console.log(`▸ unpushed commits ahead of origin/master: ${unpushed}`);
for (const [key] of selected) {
  const d = dirtyByKey.get(key);
  console.log(`  ${d.length ? "✖" : "✓"} ${key}: closure dirty=${d.length}${d.length ? " — " + d.slice(0, 3).join(" | ") + (d.length > 3 ? " …" : "") : ""}`);
}
const blocked = selected.filter(([k]) => dirtyByKey.get(k).length > 0);
if (blocked.length && !ALLOW_DIRTY) {
  console.error(
    `\n✖ clean-tree rule: ${blocked.length} app(s) have dirty closures. Land/commit the WIP first (deploy.sh rsyncs whole package dirs — dirty closure ships verbatim), or pass --allow-dirty knowingly.`,
  );
  process.exit(3);
}
if (unpushed !== "0" && !PUSH && !DRY) {
  console.error(`\n✖ ${unpushed} unpushed commit(s). Push first (sanctioned flow) or pass --push.`);
  process.exit(3);
}
if (DRY) {
  console.log("▸ dry-run: nothing deployed.");
  process.exit(0);
}
if (PUSH && unpushed !== "0") {
  console.log("▸ pushing master…");
  const p = sh("git", ["push", "origin", "master"]);
  console.log(p.out.trim().split("\n").slice(-2).join("\n"));
  if (p.status !== 0) process.exit(1);
}

// --- Parallel deploy pool ----------------------------------------------------
const LOGDIR = "/tmp/opencode/deploy-all";
mkdirSync(LOGDIR, { recursive: true });
const node24 = process.env.HOME + "/.nvm/versions/node/v24.18.0/bin";
const env = { ...process.env, PATH: `${node24}:${process.env.PATH ?? ""}` };

function deployOne([key]) {
  return new Promise((resolve) => {
    const started = Date.now();
    const logPath = join(LOGDIR, `${key}.log`);
    const child = spawn("bash", ["scripts/deploy.sh", key], { cwd: ROOT, env });
    const chunks = [];
    const timer = setTimeout(() => child.kill("SIGKILL"), TIMEOUT_MS);
    child.stdout.on("data", (d) => chunks.push(d));
    child.stderr.on("data", (d) => chunks.push(d));
    child.on("close", (code) => {
      clearTimeout(timer);
      const text = Buffer.concat(chunks).toString("utf8");
      writeFileSync(logPath, text);
      const ready = /"readyState":\s*"(READY|ERROR|BUILDING)"/.exec(text)?.[1] ?? (code === 0 ? "exit-0" : "failed");
      resolve({ key, code, ready, secs: Math.round((Date.now() - started) / 1000), logPath });
    });
  });
}
const results = [];
const queue = [...selected];
async function worker() {
  while (queue.length) {
    const row = queue.shift();
    const r = await deployOne(row);
    results.push(r);
    console.log(`${r.code === 0 ? "✓" : "✖"} ${r.key} ${r.ready} (${r.secs}s) log=${r.logPath}`);
  }
}
await Promise.all(Array.from({ length: Math.min(JOBS, selected.length) }, worker));

console.log("\n== deploy-all summary ==");
let failed = 0;
for (const r of results.sort((a, b) => a.key.localeCompare(b.key))) {
  if (r.code !== 0) failed++;
  console.log(`${r.code === 0 ? "OK  " : "FAIL"} ${r.key.padEnd(14)} ${r.ready.padEnd(10)} ${r.secs}s`);
}
console.log(failed ? `\n✖ ${failed} deploy(s) failed — logs in ${LOGDIR}/` : "\n✓ all deploys clean");
process.exit(failed ? 1 : 0);
