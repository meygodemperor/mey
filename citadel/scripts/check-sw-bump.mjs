#!/usr/bin/env node
/**
 * check-sw-bump — warning-only report: has an app's CSS/theme paint
 * changed after its service-worker VERSION last moved?
 *
 * Installed PWAs serve the cached shell until sw.js VERSION bumps
 * (cache names derive from VERSION), so a CSS/theme commit newer
 * than the last sw.js commit means installed clients keep the old
 * paint. This script only REPORTS (always exits 0) — bump VERSION
 * yourself in the CSS commit, per the verify loop.
 *
 *   node scripts/check-sw-bump.mjs            # every app with public/sw.js
 *   node scripts/check-sw-bump.mjs meyavatar  # one app (registry key or dir)
 *   node scripts/check-sw-bump.mjs foundry    # registry key → meyfoundry/web
 *
 * Args accept projects.tsv KEYS (foundry → meyfoundry/web) as well as
 * citadel-relative dirs (meyfoundry/web, meyavatar). An explicit arg that
 * is unknown, or resolves to a dir with no public/sw.js, is a FAILING
 * no-op (exit 2) — the old silent `NOTE … skipped` exit-0 hid a wasted
 * verification cycle behind a typo'd app name. WARN/OK reporting for
 * valid apps stays warning-only (exit 0). Read-only: git log + the sw.js
 * VERSION string. No writes.
 *
 * `--strict` (deploy gate mode, wired into scripts/deploy.sh preflight):
 * exit 1 instead of 0 when a WARNed app was ALREADY DEPLOYED ONCE — i.e.
 * its projects.tsv row carries a real Vercel project id (not TODO_*).
 * A first deploy/bootstrap has no installed clients to strand, so it
 * stays warn-only even under --strict. Apps proven only by the legacy
 * dir scan (no registry row) count as not-deployed — warn only; the
 * deploy gate passes --strict only when it resolved a real project id
 * itself (registry or explicit form). Exit behaviour summary:
 *   2 = bad args (unknown flag/key/dir, or explicit dir without sw.js)
 *   1 = --strict and a deployed-once app's sw.js is stale vs CSS/theme
 *   0 = everything else (WARN/OK report only)
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8" }).trim();
// Git paths are repo-root relative (citadel lives under /mey here).
const repoPrefix = relative(repoRoot, root).split("\\").join("/");

function git(args) {
  try {
    return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" });
  } catch {
    return "";
  }
}

function lastCommitFor(pathspec) {
  const out = git(["log", "-1", "--format=%H|%ct", "--", pathspec]).trim();
  if (!out) return null;
  const [hash, ts] = out.split("|");
  return { hash, ts: Number(ts) };
}

/** Latest commit touching a .css file under dir (walk name-only log). */
function lastCssCommit(dir) {
  const out = git(["log", "-60", "--format=__%H|%ct", "--name-only", "--", dir]);
  let current = null;
  for (const line of out.split("\n")) {
    if (line.startsWith("__")) {
      const [hash, ts] = line.slice(2).split("|");
      current = { hash, ts: Number(ts) };
    } else if (current && line.trim() && (line.trim().endsWith(".css") || line.includes("/themes/"))) {
      return current;
    }
  }
  return null;
}

/** Registry key → app-relative dir (projects.tsv is the single source). */
function registryPairs() {
  try {
    return readFileSync(join(root, "scripts/projects.tsv"), "utf8")
      .split("\n")
      .filter((l) => l && !l.startsWith("#"))
      .map((l) => l.split("\t"))
      .filter((f) => f[0] && f[1])
      .map(([key, dir, id]) => ({ key, dir, id: id ?? "" }));
  } catch {
    return [];
  }
}

function discoverApps() {
  const apps = new Set();
  for (const { dir } of registryPairs()) {
    if (existsSync(join(root, dir, "public/sw.js"))) apps.add(dir);
  }
  if (existsSync(join(root, "meymatrix/dev", "public/sw.js"))) apps.add("meymatrix/dev");
  // Legacy fallback for unregistered dirs (top-level + one nested level).
  for (const name of readdirSync(root, { withFileTypes: true })) {
    if (!name.isDirectory() || name.name.startsWith(".") || name.name === "node_modules") continue;
    if (existsSync(join(root, name.name, "public/sw.js"))) apps.add(name.name);
    const nested = join(root, name.name, "app");
    if (existsSync(join(nested, "public/sw.js"))) apps.add(`${name.name}/app`);
    const nestedWeb = join(root, name.name, "web");
    if (existsSync(join(nestedWeb, "public/sw.js"))) apps.add(`${name.name}/web`);
  }
  return [...apps].sort();
}

/** Resolve an explicit arg: registry key, registry dir, or existing dir. */
function resolveArg(arg) {
  const pairs = registryPairs();
  const byKey = pairs.find((p) => p.key === arg);
  if (byKey) return byKey.dir;
  if (pairs.some((p) => p.dir === arg)) return arg;
  try {
    if (statSync(join(root, arg)).isDirectory()) return arg;
  } catch { /* not a dir — unknown arg */ }
  return null;
}

const fmt = (c) => (c ? `${new Date(c.ts * 1000).toISOString().slice(0, 10)} (${c.hash.slice(0, 7)})` : "never");

/** Deployed-once = registry row carries a real (non-TODO) Vercel id. */
function deployedOnce(appDir) {
  const row = registryPairs().find((p) => p.dir === appDir);
  return Boolean(row && row.id && !row.id.startsWith("TODO_"));
}

const rawArgs = process.argv.slice(2);
if (rawArgs.includes("-h") || rawArgs.includes("--help")) {
  console.log("usage: node scripts/check-sw-bump.mjs [--strict] [registry-key | app-dir …]\n  no args = every app with public/sw.js; keys resolve via scripts/projects.tsv (foundry → meyfoundry/web).\n  unknown keys/dirs and dirs without public/sw.js exit 2 (explicit args must not no-op silently).\n  --strict exits 1 when a deployed-once app (real Vercel id in projects.tsv) is WARNed; warn-only otherwise.");
  process.exit(0);
}
const strict = rawArgs.includes("--strict");
const unknownFlags = rawArgs.filter((a) => a.startsWith("-") && a !== "--strict");
if (unknownFlags.length) {
  console.error(`✖ check-sw-bump: unknown flag(s): ${unknownFlags.join(", ")} — usage: node scripts/check-sw-bump.mjs [--strict] [registry-key | app-dir …]`);
  process.exit(2);
}
const args = rawArgs.filter((a) => a !== "--strict");
let apps;
if (args.length) {
  // Explicit mode: every arg must resolve AND carry a worker, up front —
  // a typo used to NOTE-skip with exit 0 and waste the whole verify cycle.
  const errors = [];
  apps = [];
  for (const arg of args) {
    const resolved = resolveArg(arg);
    if (!resolved) {
      errors.push(`unknown app "${arg}" (not a projects.tsv key, registry dir, or citadel dir)`);
      continue;
    }
    if (!existsSync(join(root, resolved, "public/sw.js"))) {
      errors.push(`"${arg}" → ${resolved} has no public/sw.js (nothing to check — wrong key?)`);
      continue;
    }
    apps.push(resolved);
  }
  if (errors.length) {
    for (const e of errors) console.error(`✖ check-sw-bump: ${e}`);
    console.error(`  known keys: ${registryPairs().map((p) => p.key).join(", ")}`);
    console.error(`  known dirs: ${discoverApps().join(", ")}`);
    process.exit(2);
  }
} else {
  apps = discoverApps();
}

let strictFailures = 0;
for (const app of apps) {
  const swRel = [repoPrefix, app, "public/sw.js"].filter(Boolean).join("/");
  const swAbs = join(root, app, "public/sw.js");
  if (!existsSync(swAbs)) {
    console.log(`NOTE ${app}: no public/sw.js — skipped`);
    continue;
  }
  const version = readFileSync(swAbs, "utf8").match(/const VERSION\s*=\s*"([^"]+)"/)?.[1] ?? "(unparsed)";
  const swCommit = lastCommitFor(swRel);
  const cssCommit = lastCssCommit([repoPrefix, app].filter(Boolean).join("/"));
  if (cssCommit && (!swCommit || cssCommit.ts > swCommit.ts)) {
    const deployed = deployedOnce(app);
    console.log(
      `WARN ${app}: CSS/theme last touched ${fmt(cssCommit)} AFTER sw.js VERSION "${version}" last moved ${fmt(swCommit)} — bump VERSION in public/sw.js or installed PWAs keep serving the cached paint${strict && deployed ? " [STRICT FAIL: already deployed once]" : ""}`,
    );
    if (strict && deployed) strictFailures++;
  } else {
    console.log(`OK ${app}: sw.js VERSION "${version}" (${fmt(swCommit)}) is at least as new as CSS/theme (${fmt(cssCommit)})`);
  }
}
if (strictFailures > 0) {
  console.error(`✖ check-sw-bump --strict: ${strictFailures} deployed app(s) with a stale sw.js VERSION — bump VERSION before deploying.`);
  process.exit(1);
}
console.log("check-sw-bump: WARN/OK report only (exit 0 for valid apps; unknown/no-worker explicit args exit 2) — bump rule: every visual deploy commit carries the VERSION bump");
