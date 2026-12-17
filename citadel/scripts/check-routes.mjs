#!/usr/bin/env node
/**
 * Route/asset sanity check — catch dead internal links across the apps before
 * they ship. For each app, collect every App Router `page.tsx` route, then
 * verify each internal `href="/..."` (in that app's source) resolves to a real
 * route (or a static file in `public/`).
 *
 * Run: `node scripts/check-routes.mjs` — exits non-zero on any dead link.
 */
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, sep } from "node:path";
import { findSeedUuidDuplicates } from "./check-seed-uuids.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// App list derives from the deploy registry (single source) plus the
// non-deployed showcase. New apps register in projects.tsv and are
// checked automatically — no second list to drift.
const registryApps = readFileSync(join(root, "scripts/projects.tsv"), "utf8")
  .split("\n")
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => l.split("\t")[1]);
const APPS = [...registryApps, "meymatrix/dev"];

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "node_modules" || e.name === ".next") continue;
      walk(p, out);
    } else if (/\.(tsx|ts)$/.test(e.name)) out.push(p);
  }
  return out;
}

/** Route paths under an app's `src/app`. Route groups `(name)` don't add
 * path segments; dynamic segments match any single segment. */
function routes(appApp) {
  const set = new Set();
  if (!existsSync(appApp)) return set;
  for (const f of walk(appApp)) {
    if (!f.endsWith(`${sep}page.tsx`) && !f.endsWith(`${sep}route.ts`)) continue;
    const rel = relative(appApp, dirname(f));
    const path =
      "/" +
      rel
        .split(sep)
        .filter((seg) => seg !== "" && !seg.startsWith("("))
        .join("/");
    set.add(path === "/" ? "/" : path.replace(/\/$/, ""));
  }
  return set;
}

function matches(route, hrefPath) {
  if (route === hrefPath) return true;
  const r = route.split("/");
  const h = hrefPath.split("/");
  if (r.length !== h.length) return false;
  return r.every((seg, i) => (seg.startsWith("[") ? h[i] !== "" : seg === h[i]));
}

let failures = 0;
let checkedApps = 0;

for (const app of APPS) {
  const appDir = join(root, app);
  if (!existsSync(join(appDir, "src"))) continue;
  checkedApps++;
  const routeSet = routes(join(appDir, "src/app"));
  const publicDir = join(appDir, "public");

  for (const file of walk(join(appDir, "src"))) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/href=\{?"(\/[^"#?]*)/g)) {
      const href = m[1].replace(/\/$/, "") || "/";
      if (routeSet.size && [...routeSet].some((r) => matches(r, href))) continue;
      const asFile = join(publicDir, href);
      if (existsSync(asFile) && statSync(asFile).isFile()) continue;
      console.error(`✗ ${relative(root, file)} → dead href "${href}"`);
      failures++;
    }
  }
}

// Shared-project seed-UUID gate (error-level, same failures as
// scripts/check-seed-uuids.mjs): fixed seed-auth UUIDs must be unique
// across every app on the one Supabase project.
const seedCheck = findSeedUuidDuplicates(root);
for (const d of seedCheck.duplicates) {
  console.error(`✗ duplicate seed UUID ${d.uuid} (${d.locations.join(", ")})`);
  failures++;
}

if (checkedApps === 0) {
  console.error(`✗ check-routes checked 0 apps — APPS list points at no live app. Fix scripts/check-routes.mjs.`);
  process.exit(1);
}

if (failures > 0) {
  console.error(`\n${failures} dead internal link(s).`);
  process.exit(1);
}
console.log(`✓ no dead internal links across ${checkedApps} app(s).`);
