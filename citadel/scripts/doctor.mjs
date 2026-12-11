#!/usr/bin/env node
/**
 * App wiring doctor — checks the canonical Mey app wiring that used to be
 * folklore copied (or not) from a reference app:
 *
 *   - shell theme= bindings have their pack CSS imported (+ base layer)
 *   - single font strategy (next/font double-loads @meymatrix/font/css)
 *   - transpilePackages covers @meymatrix/* JS deps (kit is source-only)
 *   - Tailwind @source paths in globals.css resolve on disk
 *   - a shipped public/sw.js is actually registered from app code
 *   - env scaffolding exists (.env.example or .env.local)
 *   - tsconfig strict-unused flags (warning only)
 *
 * Usage: node scripts/doctor.mjs [app-rel-path ...]
 * Apps default to projects.tsv rows + templates/app + meymatrix/dev.
 * Exit code 1 when any issue (warnings do not fail).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

function readText(p) {
  try { return readFileSync(p, "utf8"); } catch { return ""; }
}
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".next" || e.name === ".deploy") continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|css)$/.test(e.name)) out.push(p);
  }
  return out;
}

function doctor(appRel) {
  const appDir = join(root, appRel);
  const issues = [];
  const warnings = [];
  if (!existsSync(appDir)) return { app: appRel, issues: [`app dir missing: ${appRel}`], warnings };

  const files = walk(join(appDir, "src"));
  const globPath = join(appDir, "src/app/globals.css");
  const globals = readText(globPath);
  const allSrc = files.map((f) => readText(f)).join("\n");

  // Theme bindings vs pack imports. Only real pack ids count — other
  // components have their own theme= vocabularies (BlockNote light/dark).
  const manifest = readText(join(root, "meymatrix/ui/mey.manifest.mjs"));
  const themesObj = manifest.slice(manifest.indexOf("export const themes = {"));
  const knownPacks = new Set([...themesObj.slice(0, themesObj.indexOf("\n};")).matchAll(/^\s{2}(\w+):/gm)].map((m) => m[1]));
  const themes = new Set([...allSrc.matchAll(/theme="([a-z][a-z0-9-]*)"/g)].map((m) => m[1]).filter((id) => knownPacks.has(id)));
  for (const id of themes) {
    if (!globals.includes(`@meymatrix/ui/themes/${id}`)) {
      issues.push(`theme "${id}" is bound but its pack CSS is never imported — tokens come only from the builtin bridge`);
    }
  }
  if (themes.size && !globals.includes("@meymatrix/ui/themes/base")) {
    warnings.push("base theme layer (@meymatrix/ui/themes/base) not imported — scale tokens (space/motion/radius) exist only via the bridge");
  }

  // Single font strategy. Root layout only — nested exhibit layouts in the
  // showcase load fonts deliberately per-exhibit.
  if (/next\/font\/google/.test(readText(join(appDir, "src/app/layout.tsx")))) {
    issues.push("next/font/google loads faces already provided by @meymatrix/font/css — double download, pick the font package only");
  }

  // transpilePackages vs deps.
  const pkg = JSON.parse(readText(join(appDir, "package.json")) || "{}");
  const deps = Object.keys({ ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) }).filter((d) => d.startsWith("@meymatrix/"));
  const config = readText(join(appDir, "next.config.ts")) + readText(join(appDir, "next.config.mjs")) + readText(join(appDir, "next.config.js"));
  for (const dep of deps) {
    if (dep === "@meymatrix/font") continue; // CSS-only, transpile optional
    if (!config.includes(`"${dep}"`)) issues.push(`${dep} is a dependency but missing from transpilePackages — the source-only kit will not compile`);
  }

  // @source resolution. The template's path is generation-relative
  // (rewritten per-app by new-app.mjs), so it cannot resolve in place.
  if (appRel !== "templates/app") for (const m of globals.matchAll(/@source\s+"([^"]+)"/g)) {
    const target = resolve(dirname(globPath), m[1]);
    if (!existsSync(target)) issues.push(`@source "${m[1]}" does not resolve (Tailwind will silently skip kit utilities)`);
  }

  // Service worker shipped but never registered.
  if (existsSync(join(appDir, "public/sw.js")) && !/registerMeyServiceWorker|MeyPwaMount/.test(allSrc)) {
    issues.push("public/sw.js ships but nothing registers it (no MeyPwaMount / registerMeyServiceWorker in src)");
  }

  // Env scaffolding (only apps that actually talk to Supabase).
  const usesSupabase = deps.includes("@meymatrix/supabase") || deps.includes("@meymatrix/auth");
  if (usesSupabase && !existsSync(join(appDir, ".env.example")) && !existsSync(join(appDir, ".env.local"))) {
    warnings.push("no .env.example or .env.local — first Supabase call will throw at runtime instead of at scaffold time");
  }

  // Strict-unused flags (warning).
  const tsconfig = readText(join(appDir, "tsconfig.json"));
  if (tsconfig && !/"noUnusedLocals":\s*true/.test(tsconfig)) {
    warnings.push("tsconfig does not enable noUnusedLocals/noUnusedParameters (kit packages do)");
  }

  return { app: appRel, issues, warnings };
}

const requested = process.argv.slice(2);
const apps = requested.length
  ? requested
  : [
      ...readFileSync(join(root, "scripts/projects.tsv"), "utf8")
        .split("\n")
        .filter((l) => l && !l.startsWith("#"))
        .map((l) => l.split("\t")[1]),
      "templates/app",
      "meymatrix/dev",
    ];

let totalIssues = 0;
let totalWarnings = 0;
for (const app of apps) {
  const { issues, warnings } = doctor(app);
  totalIssues += issues.length;
  totalWarnings += warnings.length;
  const mark = issues.length ? "✗" : "✓";
  console.log(`${mark} ${app}${issues.length ? ` — ${issues.length} issue(s)` : ""}${warnings.length ? ` · ${warnings.length} warning(s)` : ""}`);
  for (const i of issues) console.log(`    ✖ ${i}`);
  for (const w of warnings) console.log(`    ! ${w}`);
}
console.log(`\ndoctor: ${totalIssues} issue(s), ${totalWarnings} warning(s) across ${apps.length} app(s).`);
process.exit(totalIssues ? 1 : 0);
