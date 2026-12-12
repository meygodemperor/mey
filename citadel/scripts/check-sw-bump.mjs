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
 *   node scripts/check-sw-bump.mjs meyavatar  # one app (citadel-relative dir)
 *
 * Read-only: git log + the sw.js VERSION string. No writes.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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

function discoverApps() {
  const apps = [];
  for (const name of readdirSync(root, { withFileTypes: true })) {
    if (!name.isDirectory() || name.name.startsWith(".") || name.name === "node_modules") continue;
    if (existsSync(join(root, name.name, "public/sw.js"))) apps.push(name.name);
    const nested = join(root, name.name, "app");
    if (existsSync(join(nested, "public/sw.js"))) apps.push(`${name.name}/app`);
  }
  return apps.sort();
}

const fmt = (c) => (c ? `${new Date(c.ts * 1000).toISOString().slice(0, 10)} (${c.hash.slice(0, 7)})` : "never");

const args = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const apps = args.length ? args : discoverApps();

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
    console.log(
      `WARN ${app}: CSS/theme last touched ${fmt(cssCommit)} AFTER sw.js VERSION "${version}" last moved ${fmt(swCommit)} — bump VERSION in public/sw.js or installed PWAs keep serving the cached paint`,
    );
  } else {
    console.log(`OK ${app}: sw.js VERSION "${version}" (${fmt(swCommit)}) is at least as new as CSS/theme (${fmt(cssCommit)})`);
  }
}
console.log("check-sw-bump: report only (exit 0 always) — bump rule: every visual deploy commit carries the VERSION bump");
