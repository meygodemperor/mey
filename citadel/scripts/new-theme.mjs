#!/usr/bin/env node
/**
 * Register a theme pack created via mey_theme_draft / mey_new_theme:
 * manifest entry + package export + builtin theme entry (when the
 * identity element has none yet), then regenerate. Round 11 F11:
 * this was four hand edits discovered via three test failures.
 *
 *   node scripts/new-theme.mjs <id> --identity <element> [--label <Label>]
 *        [--accent <#rrggbb>] [--accent2 <#rrggbb>]
 *
 * Requires meymatrix/ui/src/themes/<id>/theme.css to already exist.
 * Idempotent: existing registrations are skipped with a note.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ui = join(root, "meymatrix/ui");
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const identity = opt("--identity");
const label = opt("--label", id ? id.charAt(0).toUpperCase() + id.slice(1) : "");
if (!id || !/^[a-z][a-z0-9-]*$/.test(id) || !identity) {
  console.error("usage: node scripts/new-theme.mjs <id> --identity <element> [--label <Label>] [--accent <#hex>] [--accent2 <#hex>]");
  process.exit(1);
}
const cssPath = join(ui, `src/themes/${id}/theme.css`);
if (!existsSync(cssPath)) {
  console.error(`✗ ${cssPath} missing — author the pack CSS first (mey_theme_draft / mey_new_theme)`);
  process.exit(1);
}
const css = readFileSync(cssPath, "utf8");
const modes = [];
if (/\[data-mey-theme="[^"]+"\]/.test(css)) modes.push("dark");
if (/\[data-mey-mode="light"\]/.test(css)) modes.push("light");
if (!modes.length) modes.push("dark");
const accent = opt("--accent", css.match(/--mey-element-accent:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? "#737373");
const accent2 = opt("--accent2", css.match(/--mey-accent2:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? accent);

// 1) manifest themes entry (after the last existing theme line)
{
  const path = join(ui, "mey.manifest.mjs");
  const s = readFileSync(path, "utf8");
  if (s.includes(`${id}: { label:`)) {
    console.log("• manifest: already registered");
  } else {
    const lines = s.split("\n");
    let lastIdx = -1;
    lines.forEach((line, i) => { if (/^  [a-z][a-z0-9-]*: \{ label:/.test(line)) lastIdx = i; });
    if (lastIdx < 0) { console.error("✗ cannot locate themes block"); process.exit(1); }
    const entry = `  ${id}: { label: "${label}", identity: "${identity}", modes: ${JSON.stringify(modes)}, extends: "base", css: "src/themes/${id}/theme.css", status: "experimental" },`;
    lines.splice(lastIdx + 1, 0, entry);
    writeFileSync(path, lines.join("\n"));
    console.log("✓ mey.manifest.mjs themes entry");
  }
}

// 2) package.json export (after the last ./themes/* line)
{
  const path = join(ui, "package.json");
  const s = readFileSync(path, "utf8");
  const key = `"./themes/${id}"`;
  if (s.includes(key)) {
    console.log("• package.json: export exists");
  } else {
    const lines = s.split("\n");
    let lastIdx = -1;
    lines.forEach((line, i) => { if (line.includes('"./themes/')) lastIdx = i; });
    if (lastIdx < 0) { console.error("✗ cannot locate exports themes"); process.exit(1); }
    lines.splice(lastIdx + 1, 0, `    ${key}: "./src/themes/${id}/theme.css",`);
    writeFileSync(path, lines.join("\n"));
    console.log("✓ package.json export");
  }
}

// 3) builtin theme entry (one per element — skip if identity voiced already)
{
  const path = join(ui, "src/brand/builtin.ts");
  const s = readFileSync(path, "utf8");
  if (s.includes(`element: "${identity}"`)) {
    console.log(`• builtin: "${identity}" already has a theme entry (skipped — one builtin pack per element)`);
  } else {
    const anchor = "\n};\n\n/** Neutral fallback";
    if (!s.includes(anchor)) { console.error("✗ cannot locate ELEMENT_THEMES end"); process.exit(1); }
    const entry = `,\n  ${identity}: {\n    element: "${identity}",\n    label: "${label}",\n    modes: ${JSON.stringify(modes)},\n    tokens: { ...themedTokens("${accent}", "#ffffff").dark, ...PACK_LEGACY_TOKENS.${id}.canonical } as CSSProperties,\n    tokensAlt: { ...themedTokens("${accent}", "#ffffff").light, ...PACK_LEGACY_TOKENS.${id}.light } as CSSProperties,\n    extras: {\n      "--color-accent": "${accent}",\n      "--color-accent2": "${accent2}",\n    } as CSSProperties,\n  }`;
    writeFileSync(path, s.replace(anchor, `${entry}${anchor.slice(1)}`));
    console.log("✓ src/brand/builtin.ts entry");
  }
}

// 4) regenerate (packs.gen legacy bags come from the CSS)
execFileSync("node", [join(ui, "scripts/gen.mjs")], { cwd: ui, stdio: "inherit" });
console.log(`
Next: pnpm --filter @meymatrix/ui typecheck && pnpm --filter @meymatrix/ui test
Then mey_pack_check { id: "${id}" } and theme-check screenshots
(/showcase/theme-check?theme=${id}&mode=dark|light) on ONE dev server.`);
