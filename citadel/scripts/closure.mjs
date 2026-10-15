#!/usr/bin/env node
/**
 * Workspace closure resolver for the deploy script.
 *
 * Given an app's relative path (e.g. `inspiration/meyvanguard`), walk its
 * `dependencies` (and `devDependencies`) for `workspace:*` entries, map each
 * package name to its directory, and recurse. Prints one package directory per
 * line (the app first), so deploy.sh knows exactly what to bundle.
 *
 *   node scripts/closure.mjs inspiration/meyvanguard
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

/** Map package name -> relative dir for every workspace package.json. */
function indexWorkspace() {
  const map = new Map();
  const tops = workspaceTops();
  for (const top of tops) {
    const base = join(root, top);
    let entries = [];
    try {
      entries = readdirSync(base, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      const pkgPath = join(base, e.name, "package.json");
      try {
        const j = JSON.parse(readFileSync(pkgPath, "utf8"));
        if (j.name) map.set(j.name, relative(root, join(base, e.name)));
      } catch {
        /* not a package */
      }
    }
  }
  return map;
}

/**
 * Top-level workspace dirs, derived from the root `pnpm-workspace.yaml`
 * globs (so a new top like `meymatrix/*` is picked up automatically).
 * Falls back to a static list if the yaml can't be read/parsed.
 */
function workspaceTops() {
  try {
    const yml = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");
    const tops = new Set();
    for (const m of yml.matchAll(/"([^"*/]+)\/\*"/g)) tops.add(m[1]);
    if (tops.size) return [...tops];
  } catch {
    /* fall through */
  }
  return ["meygod", "meyvanguard", "meycult", "inspiration", "meymatrix", "meystream"];
}

const index = indexWorkspace();
const app = process.argv[2];
if (!app) {
  console.error("usage: closure.mjs <app-rel-path>");
  process.exit(1);
}

const seen = new Set();
const out = [];
const stack = [app];

while (stack.length) {
  const dir = stack.shift();
  if (seen.has(dir)) continue;
  seen.add(dir);
  out.push(dir);

  let j;
  try {
    j = JSON.parse(readFileSync(join(root, dir, "package.json"), "utf8"));
  } catch {
    continue;
  }
  for (const field of ["dependencies", "devDependencies"]) {
    for (const [name, range] of Object.entries(j[field] ?? {})) {
      if (typeof range !== "string" || !range.startsWith("workspace:")) continue;
      const depDir = index.get(name);
      if (depDir && !seen.has(depDir)) stack.push(depDir);
    }
  }
}

for (const dir of out) console.log(dir);
