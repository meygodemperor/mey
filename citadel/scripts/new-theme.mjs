#!/usr/bin/env node
/**
 * Register a theme pack created via mey_theme_draft / mey_new_theme:
 * manifest entry + package export + builtin theme entry (when the
 * identity element has none yet), then regenerate. Round 11 F11:
 * this was four hand edits discovered via three test failures.
 *
 *   node scripts/new-theme.mjs <id> --identity <element> [--label <Label>]
 *        [--accent <#rrggbb>] [--accent2 <#rrggbb>]
 *        [--ink-dark <#rrggbb>] [--ink-light <#rrggbb>]
 *        [--nav-dark <css>] [--nav-light <css>] [--nav-font <css>]
 *        [--font-heading <key>] [--font-body <key>] [--font-label <key>]
 *        [--font-logo <key>] [--font-mono <key>]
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
  console.error("usage: node scripts/new-theme.mjs <id> --identity <element> [--label <Label>] [--accent <#hex>] [--accent2 <#hex>] [--ink-dark <#hex>] [--ink-light <#hex>] [--nav-dark <css>] [--nav-light <css>] [--nav-font <css>] [--font-heading <key>] [--font-body <key>] [--font-label <key>] [--font-logo <key>] [--font-mono <key>]");
  process.exit(1);
}
const cssPath = join(ui, `src/themes/${id}/theme.css`);
if (!existsSync(cssPath)) {
  console.error(`✗ ${cssPath} missing — author the pack CSS first (mey_theme_draft / mey_new_theme)`);
  process.exit(1);
}
const css = readFileSync(cssPath, "utf8");
// Round 18: defaults are parsed from the pack CSS (flags remain
// overrides) — modes follow the plain block's color-scheme (canonical),
// per-mode inks/nav/fonts come from the block that actually carries
// that mode, instead of the old hardcoded "#ffffff"/generic nav.
function packBlock(modeSel) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = modeSel
    ? new RegExp(`${esc(`[data-mey-theme="${id}"][data-mey-mode="${modeSel}"]`)}\\s*\\{`)
    : new RegExp(`${esc(`[data-mey-theme="${id}"]`)}(?!\\[data-mey-mode)\\s*\\{`);
  const m = re.exec(css);
  if (!m) return { vars: {}, scheme: null };
  const open = css.indexOf("{", m.index);
  const close = css.indexOf("\n}", open);
  const body = close < 0 ? css.slice(open) : css.slice(open, close);
  return {
    vars: Object.fromEntries([...body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((x) => [x[1], x[2].trim()])),
    scheme: body.match(/color-scheme:\s*(\w+)/)?.[1] ?? null,
  };
}
const plainBlock = packBlock(null);
const darkBlock = packBlock("dark");
const lightBlock = packBlock("light");
const plainVars = plainBlock.vars;
const canonicalMode = plainBlock.scheme === "light" || plainBlock.scheme === "dark" ? plainBlock.scheme : null;
const modes = (() => {
  if (canonicalMode) {
    const other = canonicalMode === "light" ? "dark" : "light";
    const otherVars = other === "dark" ? darkBlock.vars : lightBlock.vars;
    return Object.keys(otherVars).length ? [canonicalMode, other] : [canonicalMode];
  }
  if (Object.keys(darkBlock.vars).length) return ["dark", ...(Object.keys(lightBlock.vars).length ? ["light"] : [])];
  if (Object.keys(lightBlock.vars).length) return ["light"];
  return ["dark"];
})();
const accent = opt("--accent", css.match(/--mey-element-accent:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? "#737373");
const accent2 = opt("--accent2", css.match(/--mey-accent2:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? accent);
// Round 13: inks/nav defaults. Round 18: parsed from the pack CSS —
// --ink-* is the primary-foreground fed to themedTokens per mode
// (--mey-text of that mode's block, hex-only); --nav-* set
// backgroundDark/backgroundLight on the builtin nav (--mey-nav-bg).
const hexOr = (v, fallback) =>
  typeof v === "string" && /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(v.trim()) ? v.trim() : fallback;
const inkDark = opt("--ink-dark", hexOr((canonicalMode === "dark" ? plainVars : darkBlock.vars)["--mey-text"], "#ffffff"));
const inkLight = opt("--ink-light", hexOr((canonicalMode === "light" ? plainVars : lightBlock.vars)["--mey-text"], "#ffffff"));
const navDark = opt("--nav-dark", darkBlock.vars["--mey-nav-bg"] ?? (canonicalMode === "dark" ? plainVars["--mey-nav-bg"] : undefined));
const navLight = opt("--nav-light", lightBlock.vars["--mey-nav-bg"] ?? (canonicalMode === "light" ? plainVars["--mey-nav-bg"] : undefined));
// Nav line/shadow ride extras (the builtin nav entry has no such
// fields; MeyNav voices read them as CSS vars on the shell scope).
const navExtraLines = [
  ["--mey-nav-line", plainVars["--mey-nav-line"]],
  ["--mey-nav-shadow", plainVars["--mey-nav-shadow"]],
].filter(([, v]) => v !== undefined).map(([k, v]) => `      "${k}": ${JSON.stringify(v)},`).join("\n");

// Round 14: validate --font-* BEFORE writing anything (manifest/package/
// builtin were already edited by the time the old check ran). Keys are
// MeyFontKeys (fonts.ts MEY_FONTS); the key's primary family must be a
// face @meymatrix/font/css actually vendored/loads, or the pack silently
// falls back. Fail listing the vendored set.
const FONT_ROLES = [
  ["--font-heading", "heading"],
  ["--font-body", "body"],
  ["--font-label", "label"],
  ["--font-logo", "logo"],
  ["--font-hero", "hero"],
  ["--font-mono", "mono"],
];
const FONT_STACKS = (() => {
  const src = readFileSync(join(ui, "src/brand/fonts.ts"), "utf8");
  const out = {};
  for (const m of src.matchAll(/^\s{2}([a-z]+): \{ label: "[^"]+", stack: '([^']+)' \}/gm)) out[m[1]] = m[2];
  return out;
})();
const VENDORED_FONTS = (() => {
  const loaded = new Set();
  const famName = { "chakra-petch": "Chakra Petch", oswald: "Oswald", "space-grotesk": "Space Grotesk", rajdhani: "Rajdhani", "permanent-marker": "Permanent Marker", "noto-sans-egyptian-hieroglyphs": "Noto Sans Egyptian Hieroglyphs", inter: "Inter", "jetbrains-mono": "JetBrains Mono" };
  const fontCss = readFileSync(join(root, "meymatrix/font/css.css"), "utf8");
  for (const m of fontCss.matchAll(/@fontsource\/([a-z0-9-]+)/g)) {
    loaded.add(famName[m[1]] ?? m[1].split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "));
  }
  for (const m of fontCss.matchAll(/font-family:\s*"([^"]+)"/g)) loaded.add(m[1]);
  return loaded;
})();
// Round 18: a role's font defaults to the key whose stack's primary
// family matches the pack CSS's --mey-font-<role> (plain block), when
// that key is vendored; flags remain overrides. Unvendored parsed
// families are skipped with a note — never a hard fail for a default.
const primaryFamily = (stack) => stack.match(/"([^"]+)"/)?.[1] ?? stack.split(",")[0].trim();
const parsedFontKey = (role) => {
  const v = plainVars[`--mey-font-${role}`];
  if (!v) return undefined;
  const fam = primaryFamily(v).toLowerCase();
  const hit = Object.entries(FONT_STACKS).find(([, stack]) => primaryFamily(stack).toLowerCase() === fam);
  return hit?.[0];
};
const isVendoredKey = (key) => {
  const stack = FONT_STACKS[key];
  return Boolean(stack) && [...VENDORED_FONTS].some((f) => f.toLowerCase() === primaryFamily(stack).toLowerCase());
};
const chosenFonts = FONT_ROLES.map(([flag, role]) => {
  const flagVal = opt(flag);
  if (flagVal !== undefined) return [role, flagVal];
  const key = parsedFontKey(role);
  if (!key) return [role, undefined];
  if (!isVendoredKey(key)) {
    console.log(`• font ${role}: pack names "${primaryFamily(FONT_STACKS[key])}" (key "${key}") but @meymatrix/font/css does not vend it — skipped (host-load via extras if deliberate)`);
    return [role, undefined];
  }
  return [role, key];
}).filter(([, v]) => v !== undefined);
for (const [role, key] of chosenFonts) {
  const stack = FONT_STACKS[key];
  if (!stack) { console.error(`✗ --font-${role} "${key}" is not a MeyFontKey (known: ${Object.keys(FONT_STACKS).join(", ")})`); process.exit(1); }
  const family = stack.match(/"([^"]+)"/)?.[1] ?? stack;
  if (![...VENDORED_FONTS].some((f) => f.toLowerCase() === family.toLowerCase())) {
    console.error(`✗ --font-${role} "${key}" names "${family}", which @meymatrix/font/css does not vend/load — silent fallback.\n  Vendored/loaded families: ${[...VENDORED_FONTS].sort().join(", ")}\n  (Host-load the face in the app and wire it via extras instead of ELEMENT_FONTS.)`);
    process.exit(1);
  }
}
// Nav font: --nav-font wins; else the pack CSS's --mey-font-heading
// stack; else --font-heading's stack (MEY_FONTS); else system default.
const navFont = opt("--nav-font") ?? plainVars["--mey-font-heading"] ?? (opt("--font-heading") && FONT_STACKS[opt("--font-heading")] ? FONT_STACKS[opt("--font-heading")] : "system-ui, sans-serif");
const navEntry = () => {
  const background = plainVars["--mey-nav-bg"] ?? navDark ?? "rgba(10, 10, 10, 0.92)";
  if (!navDark && !navLight && !plainVars["--mey-nav-bg"]) return `nav: { background: ${JSON.stringify(background)}, font: ${JSON.stringify(navFont)} },`;
  const parts = [`background: ${JSON.stringify(background)}`];
  if (navDark) parts.push(`backgroundDark: ${JSON.stringify(navDark)}`);
  if (navLight) parts.push(`backgroundLight: ${JSON.stringify(navLight)}`);
  parts.push(`font: ${JSON.stringify(navFont)}`);
  return `nav: { ${parts.join(", ")} },`;
};

console.log(`• parsed defaults from theme.css: modes=${JSON.stringify(modes)} inkDark=${inkDark} inkLight=${inkLight} navDark=${navDark ?? "—"} navLight=${navLight ?? "—"} fonts=${chosenFonts.map(([r, k]) => `${r}:${k}`).join(", ") || "none"}`);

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
    // The last themes export may be the exports object's final entry (no
    // trailing comma) — inserting after it verbatim breaks the JSON
    // (round 13 probe catch). Comma-terminate the previous line, and the
    // new line only when another export (or closing brace handling)
    // follows; never leave a trailing comma before the closing brace.
    if (!lines[lastIdx].trimEnd().endsWith(",")) lines[lastIdx] = lines[lastIdx].trimEnd() + ",";
    const nextIsClose = (lines[lastIdx + 1] ?? "").trim().startsWith("}");
    lines.splice(lastIdx + 1, 0, `    ${key}: "./src/themes/${id}/theme.css"${nextIsClose ? "" : ","}`);
    writeFileSync(path, lines.join("\n"));
    console.log("✓ package.json export");
  }
}

// 3) builtin theme entry (one per element — skip if identity voiced already)
{
  const path = join(ui, "src/brand/builtin.ts");
  const s = readFileSync(path, "utf8");
  const genericRe = new RegExp(`\\n  ${identity}: generic\\([^\\n]*\\),`);
  if (s.includes(`element: "${identity}"`)) {
    console.log(`• builtin: "${identity}" already has a theme entry (skipped — one builtin pack per element)`);
  } else if (genericRe.test(s)) {
    const entry = `  ${identity}: {
    element: "${identity}",
    label: "${label}",
    modes: ${JSON.stringify(modes)},
    tokens: { ...themedTokens("${accent}", "${inkDark}").dark, ...PACK_LEGACY_TOKENS.${id}.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("${accent}", "${inkLight}").light, ...PACK_LEGACY_TOKENS.${id}.light } as CSSProperties,
    extras: {
      "--color-accent": "${accent}",
      "--color-accent2": "${accent2}",
${navExtraLines}
    } as CSSProperties,
    ${navEntry()}
  }`;
    writeFileSync(path, s.replace(genericRe, `\n${entry},`));
    console.log(`✓ src/brand/builtin.ts entry (replaced generic() — no duplicate key)`);
  } else {
    const anchor = "\n};\n\n/** Neutral fallback";
    if (!s.includes(anchor)) { console.error("✗ cannot locate ELEMENT_THEMES end"); process.exit(1); }
    const entry = `,\n  ${identity}: {\n    element: "${identity}",\n    label: "${label}",\n    modes: ${JSON.stringify(modes)},\n    tokens: { ...themedTokens("${accent}", "${inkDark}").dark, ...PACK_LEGACY_TOKENS.${id}.canonical } as CSSProperties,\n    tokensAlt: { ...themedTokens("${accent}", "${inkLight}").light, ...PACK_LEGACY_TOKENS.${id}.light } as CSSProperties,\n    extras: {\n      "--color-accent": "${accent}",\n      "--color-accent2": "${accent2}",\n${navExtraLines}\n    } as CSSProperties,\n    ${navEntry()}\n  }`;
    writeFileSync(path, s.replace(anchor, `${entry}${anchor.slice(1)}`));
    console.log("✓ src/brand/builtin.ts entry");
  }
}

// 3b) theme-check showcase import (round 12: hand-edit discovered late)
{
  const path = join(root, "meymatrix/dev/src/app/showcase/theme-check/page.tsx");
  const s = readFileSync(path, "utf8");
  const imp = `import "@meymatrix/ui/themes/${id}";`;
  if (s.includes(imp)) {
    console.log("• theme-check: import exists");
  } else {
    const lines = s.split("\n");
    let lastIdx = -1;
    lines.forEach((line, i) => { if (line.includes('import "@meymatrix/ui/themes/')) lastIdx = i; });
    if (lastIdx >= 0) { lines.splice(lastIdx + 1, 0, imp); writeFileSync(path, lines.join("\n")); console.log("✓ theme-check import"); }
    else console.log("! theme-check: no themes import anchor found — add by hand");
  }
}

// 3c) ELEMENT_FONTS entry (round 13: font opts used to be hand-edited;
// new-element adds GENERIC_FONTS for a new element — replace it when the
// caller names real faces). Values are MeyFontKey names from fonts.ts.
{
  // FONT_ROLES/chosenFonts + vendored validation ran before any writes (above).
  const chosen = chosenFonts;
  if (chosen.length) {
    const path = join(ui, "src/brand/fonts.ts");
    const s = readFileSync(path, "utf8");
    const entry = `  ${identity}: { ${chosen.map(([role, key]) => `${role}: "${key}"`).join(", ")} },`;
    const lineRe = new RegExp(`^  ${identity}: .*,$`, "m");
    if (lineRe.test(s)) {
      writeFileSync(path, s.replace(lineRe, entry));
      console.log(`✓ src/brand/fonts.ts ELEMENT_FONTS entry for "${identity}" (replaced existing)`);
    } else {
      const anchor = "\n};\n\n/** An element's font map.";
      if (!s.includes(anchor)) { console.error("✗ cannot locate ELEMENT_FONTS end"); process.exit(1); }
      writeFileSync(path, s.replace(anchor, `\n${entry}${anchor}`));
      console.log(`✓ src/brand/fonts.ts ELEMENT_FONTS entry for "${identity}"`);
    }
  }
}

// 4) regenerate (packs.gen legacy bags come from the CSS)
execFileSync("node", [join(ui, "scripts/gen.mjs")], { cwd: ui, stdio: "inherit" });
console.log(`
Next: pnpm --filter @meymatrix/ui typecheck && pnpm --filter @meymatrix/ui test
Then mey_pack_check { id: "${id}" } and theme-check screenshots
(/showcase/theme-check?theme=${id}&mode=dark|light) on ONE dev server.`);
