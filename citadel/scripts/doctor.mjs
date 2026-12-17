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
 *   - skill references resolve (SKILL.md backtick paths exist)
 *   - MCP tool catalog snapshot matches scripts/mcp-server.mjs
 *
 * Usage: node scripts/doctor.mjs [app-rel-path ...] [--ports]
 * `--ports` lists workspace dev servers currently listening (info only).
 * Apps default to projects.tsv rows + templates/app + meymatrix/dev.
 * Exit code 1 when any issue (warnings do not fail).
 */
import { execFileSync } from "node:child_process";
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

/**
 * Deploy-registry nested-path fixture: deploy.sh derives project name +
 * domain/DNS from the registry KEY (foundry → foundry.meyempire.com),
 * never basename(APP_REL) — nested layouts (meyfoundry/web, meychess/app)
 * otherwise attach web./app.meyempire.com and collide across apps. Pins
 * the two known nested rows + the generic invariant for any nested row
 * whose leaf is web/app.
 */
function deployRegistryCheck() {
  const issues = [];
  const rows = readText(join(root, "scripts/projects.tsv"))
    .split("\n")
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("\t"));
  const byKey = new Map(rows.map(([k, p]) => [k, p]));
  const fixtures = [
    ["foundry", "meyfoundry/web"],
    ["meychess", "meychess/app"],
  ];
  for (const [key, appRel] of fixtures) {
    if (!byKey.has(key)) continue;
    if (byKey.get(key) !== appRel) {
      issues.push(`deploy fixture: registry key "${key}" must map to ${appRel} (got ${byKey.get(key)})`);
    }
    const domainSub = key; // deploy.sh derives DOMAIN_SUB from the key
    const leaf = appRel.split("/").pop();
    if (domainSub === leaf) {
      issues.push(`deploy fixture: "${key}" (${appRel}) would derive domain ${leaf}.meyempire.com from basename — nested paths must derive from the registry key`);
    }
  }
  for (const [key, appRel] of rows) {
    if (!key || !appRel || !appRel.includes("/")) continue;
    const leaf = appRel.split("/").pop();
    if ((leaf === "web" || leaf === "app") && key === leaf) {
      issues.push(`deploy registry: nested app ${appRel} has key "${key}" equal to its leaf — domain would collide (derive from key, rename the key)`);
    }
  }
  return issues;
}

function skillLint() {
  const warnings = [];
  const roots = [
    { dir: join(root, ".opencode/skills"), base: root },
    { dir: join(root, "..", ".opencode/skills"), base: join(root, "..") },
  ];
  for (const { dir, base } of roots) {
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const skillPath = join(dir, entry.name, "SKILL.md");
      if (!existsSync(skillPath)) {
        warnings.push(`skill ${entry.name} has no SKILL.md`);
        continue;
      }
      const text = readFileSync(skillPath, "utf8");
      for (const m of text.matchAll(/`([a-z0-9_./-]+)`/g)) {
        const ref = m[1];
        if (!/^(meymatrix\/|templates\/|scripts\/|\.opencode\/|meyavatar\/|meydelta\/|docs\/)/.test(ref)) continue;
        if (ref.includes("*") || ref.includes("<")) continue;
        const clean = ref.replace(/[.,;:]+$/, "");
        // Root (/mey) skills legitimately cite citadel-relative paths like
        // scripts/deploy.sh — accept a hit under any candidate base.
        const bases = [...new Set([base, root, join(root, "..")])];
        if (!bases.some((b) => existsSync(join(b, clean)))) warnings.push(`skill ${entry.name}: referenced path missing: ${clean}`);
      }
    }
  }
  return [...new Set(warnings)];
}

function catalogCheck() {
  const server = readText(join(root, "meymatrix/ui/scripts/mcp-server.mjs"));
  const live = [...new Set([...server.matchAll(/name: "(mey_[a-z_]+)"/g)].map((m) => m[1]))].sort();
  const snapPath = join(root, "scripts/mcp-tools.snapshot.json");
  if (!existsSync(snapPath)) return [`MCP catalog snapshot missing (${snapPath}) — create it from the TOOLS list in meymatrix/ui/scripts/mcp-server.mjs`];
  const snap = [...(JSON.parse(readText(snapPath) || "{}").tools ?? [])].sort();
  const added = live.filter((t) => !snap.includes(t));
  const removed = snap.filter((t) => !live.includes(t));
  if (!added.length && !removed.length) return [];
  return [
    `MCP tool catalog drift (added: ${added.join(", ") || "—"}; removed: ${removed.join(", ") || "—"}) — update scripts/mcp-tools.snapshot.json + meymatrix-ui skill so fresh sessions discover the tools (host catalogs freeze at session start)`,
  ];
}

function portsReport() {
  const apps = readFileSync(join(root, "scripts/projects.tsv"), "utf8")
    .split("\n").filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("\t")[1]);
  const wanted = new Map();
  for (const app of [...apps, "meymatrix/dev"]) {
    const pkg = JSON.parse(readText(join(root, app, "package.json")) || "{}");
    const m = (pkg.scripts?.dev ?? "").match(/--port\s+(\d+)/);
    if (m) wanted.set(Number(m[1]), app);
  }
  let listening = [];
  try {
    const out = execFileSync("ss", ["-ltnp"], { encoding: "utf8" });
    for (const line of out.split("\n")) {
      const m = line.match(/:(\d+)\s+\*:\*.*pid=(\d+)/);
      if (m && wanted.has(Number(m[1]))) listening.push({ port: Number(m[1]), app: wanted.get(Number(m[1])), pid: m[2] });
    }
  } catch { /* ss unavailable — report nothing */ }
  console.log("workspace dev servers:");
  if (!listening.length) console.log("  (none listening)");
  for (const l of listening) console.log(`  :${l.port}  ${l.app}  pid ${l.pid}`);
  if (listening.length > 2) console.log("\n  ! more than two dev servers running — stop the helpers (one-server discipline; see mey-recreate skill)");
  return listening.length > 2 ? 1 : 0;
}

if (process.argv.includes("--ports")) {
  process.exit(portsReport());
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
for (const w of skillLint()) {
  totalWarnings += 1;
  console.log(`! skill: ${w}`);
}
function genCheck() {
  try {
    execFileSync("node", [join(root, "meymatrix/ui/scripts/gen.mjs"), "--check"], {
      cwd: join(root, "meymatrix/ui"), timeout: 90_000, stdio: "pipe",
    });
    return [];
  } catch {
    return ["generated artifacts stale (meymatrix/ui gen --check failed) — run: pnpm --filter @meymatrix/ui gen, then commit the regenerated files"];
  }
}
for (const i of genCheck()) {
  totalIssues += 1;
  console.log(`✖ gen: ${i}`);
}
for (const i of catalogCheck()) {
  totalIssues += 1;
  console.log(`✖ mcp: ${i}`);
}
for (const i of deployRegistryCheck()) {
  totalIssues += 1;
  console.log(`✖ deploy: ${i}`);
}
console.log(`\ndoctor: ${totalIssues} issue(s), ${totalWarnings} warning(s) across ${apps.length} app(s).`);
process.exit(totalIssues ? 1 : 0);
