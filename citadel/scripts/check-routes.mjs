#!/usr/bin/env node
/**
 * Route/asset sanity check — catch dead internal links across the apps before
 * they ship. For each app, collect every App Router `page.tsx` route, then
 * verify each internal `href="/..."` (in that app's source) resolves to a real
 * route (or a static file in `public/`).
 *
 * Run: `node scripts/check-routes.mjs` — exits non-zero on any dead link.
 * Scoped: `node scripts/check-routes.mjs --app <citadel-relative-dir>` (repeatable)
 * checks only that app — its dead links, and seed-UUID duplicates involving
 * it — so one builder's stub does not fail everyone's verification.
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

/** `--app <dir>` scoping (repeatable, `--app=<dir>` too). Unknown flags fail loud. */
function parseAppScope(argv) {
  const scope = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--app") {
      const v = argv[++i];
      if (!v) {
        console.error("✖ check-routes: --app needs a citadel-relative dir (e.g. --app meyfoundry/web)");
        process.exit(2);
      }
      scope.push(v);
    } else if (a.startsWith("--app=")) {
      scope.push(a.slice("--app=".length));
    } else if (a === "-h" || a === "--help") {
      console.log("usage: node scripts/check-routes.mjs [--app <citadel-relative-dir> …]\n  no --app = every registry app + meymatrix/dev; --app scopes dead links + the seed-UUID gate to that dir.");
      process.exit(0);
    } else {
      console.error(`✖ check-routes: unknown arg "${a}" — usage: node scripts/check-routes.mjs [--app <dir> …]`);
      process.exit(2);
    }
  }
  return scope
    .map((s) => s.replace(/^\.\//, "").replace(/\/+$/, ""))
    .filter(Boolean);
}

const APP_SCOPE = parseAppScope(process.argv.slice(2));
for (const dir of APP_SCOPE) {
  if (!existsSync(join(root, dir))) {
    console.error(`✖ check-routes: --app dir does not exist: ${dir} (citadel-relative)`);
    process.exit(2);
  }
}
const APPS = APP_SCOPE.length ? APP_SCOPE : [...registryApps, "meymatrix/dev"];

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
// across every app on the one Supabase project. Scoped runs (--app)
// only fail on duplicates involving the scoped app(s).
const seedCheck = APP_SCOPE.length
  ? {
      duplicates: [
        ...new Map(
          APP_SCOPE.flatMap((dir) => findSeedUuidDuplicates(root, dir).duplicates).map((d) => [d.uuid, d]),
        ).values(),
      ],
    }
  : findSeedUuidDuplicates(root);
for (const d of seedCheck.duplicates) {
  console.error(`✗ duplicate seed UUID ${d.uuid} (${d.locations.join(", ")})`);
  failures++;
}

if (checkedApps === 0) {
  console.error(`✗ check-routes checked 0 apps — APPS list points at no live app. Fix scripts/check-routes.mjs.`);
  process.exit(1);
}

// Blanket schema-revoke lint (2026-12-18 incident): a migration that
// revokes write grants from anon/authenticated on ALL public tables
// breaks every browser-direct write in the shared project at once —
// twice now (MeyLearn template → MeySuperpower copy). Grants are
// per-migration; blanket revokes are forbidden. Historical offender
// allowlisted: its damage was superseded by the restore migration.
// Comment lines are stripped so incident notes mentioning the pattern
// don't trip their own lint.
const REVOKE_ALL_ALLOWLIST = new Set(["20261211000005_meylearn_rls_and_demo_seed.sql"]);
const migrationsDir = join(root, "supabase", "migrations");
const REVOKE_ALL_RE = /revoke[^;]*\bon\s+all\s+tables\s+in\s+schema\s+public\b/i;
if (existsSync(migrationsDir)) {
  for (const name of readdirSync(migrationsDir).sort()) {
    if (!name.endsWith(".sql") || REVOKE_ALL_ALLOWLIST.has(name)) continue;
    const lines = readFileSync(join(migrationsDir, name), "utf8").split("\n");
    lines.forEach((line, idx) => {
      const code = line.replace(/--.*$/, "");
      if (REVOKE_ALL_RE.test(code)) {
        console.error(`✗ supabase/migrations/${name}:${idx + 1} blanket revoke on all public tables — forbidden (2026-12-18 incident). Revoke per-table instead.`);
        failures++;
      }
    });
  }
}

if (failures > 0) {
  console.error(`\n${failures} check-routes failure(s).`);
  process.exit(1);
}
console.log(`✓ no dead internal links across ${checkedApps} app(s), seed UUIDs unique, no blanket schema revokes.`);
