#!/usr/bin/env node
/**
 * Scaffold a new Mey app from templates/app.
 *
 *   node scripts/new-app.mjs <slug> [--theme <pack>] [--dir <name>]
 *
 * <slug> is the bare name without the Mey prefix (e.g. `hero` -> dir
 * `meyhero`, package `@meyhero/app`, display `MeyHero`). Steps:
 *   1. copy templates/app to citadel/<dir> (refuses if it exists)
 *   2. allocate the next free odd port (>= 3113) from package.json dev scripts
 *   3. replace MeyTemplate/meytemplate/@meytemplate tokens + port + theme
 *   4. add the workspace member, a projects.tsv row, and a dev:<slug> script
 *
 * Does NOT run pnpm install — do that next, then `pnpm dev:<slug>`.
 */
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const args = process.argv.slice(2);
const slugArg = args.find((a) => !a.startsWith("--"));
const themeArg = args.includes("--theme") ? args[args.indexOf("--theme") + 1] : "porcelain";
const dirArg = args.includes("--dir") ? args[args.indexOf("--dir") + 1] : undefined;

if (!slugArg || !/^[a-z][a-z0-9-]*$/.test(slugArg)) {
  console.error("usage: node scripts/new-app.mjs <slug> [--theme <pack>] [--dir <name>]");
  process.exit(1);
}

const slug = slugArg.replace(/^mey/, "");
const pascal = slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const dir = dirArg ?? `mey${slug}`;
const display = `Mey${pascal}`;
const dest = join(root, dir);

if (existsSync(dest)) {
  console.error(`✗ ${dir}/ already exists — refusing to overwrite.`);
  process.exit(1);
}

/* Allocate the next free odd port from every package.json dev script. */
let maxPort = 3111;
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name === "node_modules" || entry.name === ".deploy" || entry.name.startsWith(".")) continue;
  const candidates = [join(root, entry.name, "package.json"), join(root, entry.name, "app", "package.json")];
  for (const pkgPath of candidates) {
    if (!existsSync(pkgPath)) continue;
    const m = readFileSync(pkgPath, "utf8").match(/--port\s+(\d+)/g) ?? [];
    for (const hit of m) maxPort = Math.max(maxPort, Number(hit.match(/\d+/)[0]));
  }
}
const port = maxPort % 2 === 0 ? maxPort + 1 : maxPort + 2;

/* Copy + token-replace text files. */
cpSync(join(root, "templates/app"), dest, { recursive: true });
const TEXT = /\.(ts|tsx|css|json|md|js|mjs)$/;
function replaceInFile(file) {
  let s = readFileSync(file, "utf8");
  s = s
    .replaceAll("MeyTemplate", display)
    .replaceAll("@meytemplate/app", `@mey${slug}/app`)
    .replaceAll("meytemplate", `mey${slug}`)
    .replaceAll("3113", String(port));
  if (file.endsWith("AppShell.tsx")) {
    const identity = { porcelain: "sun", brutal: "fire", paper: "lightning", signal: "style", way: "way", neutral: "sun" }[themeArg] ?? "sun";
    s = s.replaceAll('element="sun"', `element="${identity}"`);
    if (themeArg !== "porcelain") s = s.replaceAll("porcelain", themeArg);
  }
  if (themeArg !== "porcelain" && file.endsWith("globals.css")) {
    s = s.replaceAll("porcelain", themeArg);
  }
  if (file.endsWith("tsconfig.json")) {
    const depth = dir.split("/").length;
    s = s.replace('"extends": "../tsconfig.base.json"', `"extends": "${"../".repeat(depth)}tsconfig.base.json"`);
  }
  writeFileSync(file, s);
}
(function walk(d) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (TEXT.test(e.name)) replaceInFile(p);
  }
})(dest);

/* Workspace membership. */
const wsPath = join(root, "pnpm-workspace.yaml");
const ws = readFileSync(wsPath, "utf8");
if (!ws.includes(`"${dir}"`) && !ws.includes(`'${dir}'`)) {
  const lines = ws.replace(/\s*$/, "\n").split("\n");
  const indent = lines.some((l) => /^\s*-\s/.test(l)) ? "  " : "  ";
  lines.push(`${indent}- "${dir}"`);
  writeFileSync(wsPath, lines.filter((l) => l !== "").join("\n") + "\n");
}

/* Deploy registry row. */
const tsvPath = join(here, "projects.tsv");
const tsv = readFileSync(tsvPath, "utf8");
if (!tsv.split("\n").some((l) => l.startsWith(`${slug}\t`))) {
  writeFileSync(tsvPath, tsv.replace(/\s*$/, "\n") + `${slug}\t${dir}\tTODO_vercel_project_id\n`);
}

/* Root dev script (text insert after dev:matrix so formatting is preserved). */
const rootPkgPath = join(root, "package.json");
const rootPkg = readFileSync(rootPkgPath, "utf8");
const scriptKey = `dev:${slug}`;
if (!rootPkg.includes(`"${scriptKey}"`)) {
  const withScript = rootPkg.replace(
    /("dev:matrix": "[^"]*",\n)/,
    `$1    "${scriptKey}": "pnpm --filter @mey${slug}/app dev",\n`,
  );
  if (withScript === rootPkg) {
    console.warn(`! could not insert ${scriptKey} into package.json — add it by hand.`);
  } else {
    writeFileSync(rootPkgPath, withScript);
  }
}

console.log(`✓ scaffolded ${display} at ${dir}/ (port ${port}, theme ${themeArg})`);
console.log(`  next: pnpm install && pnpm dev:${slug}`);
