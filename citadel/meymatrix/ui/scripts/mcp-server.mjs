#!/usr/bin/env node
/**
 * @meymatrix/ui MCP server — the OpenCode-facing view of the kit.
 *
 * A read/view layer over generated artifacts, never a second source of
 * truth: every answer derives from mey.manifest.mjs, src/tokens.ts, the
 * theme CSS files, or templates/app. If a tool and the repo disagree, the
 * tool is wrong. Stdio transport, newline-delimited JSON-RPC (MCP
 * 2025-11-25), zero dependencies.
 *
 * Run:  node scripts/mcp-server.mjs        (stdio)
 * Wire: citadel/.opencode/opencode.json   (local server "meymatrix")
 */
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const uiRoot = join(here, "..");
const citadelRoot = join(uiRoot, "..", "..");

/* Data derivation — reloaded whenever a source file changes on disk, so a
 * long-lived server never serves stale answers (manifest edits, new theme
 * CSS, token edits are picked up without a restart). */
let entries = {};
let themes = {};
let manifestExports = {};
let tokenSpecs = [];
let wildcardSpecs = [];
let requiredTokens = [];
let ELEMENT_ACCENTS = {};
let DECLARED_SLOTS = new Set();
let SLOT_ALLOWLIST = new Set();
let SLOT_CONSUMED = new Set();
let THEME_VAR_PACKS = {};
let BUILTIN_MODES = {};
let BUILTIN_NAV_LIGHT = {};
let REGISTERED_MODES = {};
let ROOT_EXPORTS = new Set();
let PROPS = {};
let generatedFrom = null;
const loadedMtimes = { manifest: 0, tokens: 0, elements: 0, props: 0, builtin: 0, wordmark: 0 };

function mtimeOf(path) {
  try { return statSync(path).mtimeMs; } catch { return 0; }
}

async function loadKit(force = false) {
  const manifestPath = join(uiRoot, "mey.manifest.mjs");
  const tokensPath = join(uiRoot, "src/tokens.ts");
  const elementsPath = join(uiRoot, "src/elements.ts");
  const propsPath = join(uiRoot, "src/brand/props.gen.json");
  const builtinPath = join(uiRoot, "src/brand/builtin.ts");
  const wordmarkPath = join(uiRoot, "src/wordmark/MeyWordmark.tsx");
  const m = { manifest: mtimeOf(manifestPath), tokens: mtimeOf(tokensPath), elements: mtimeOf(elementsPath), props: mtimeOf(propsPath), builtin: mtimeOf(builtinPath), wordmark: mtimeOf(wordmarkPath) };
  if (!force && m.manifest === loadedMtimes.manifest && m.tokens === loadedMtimes.tokens && m.elements === loadedMtimes.elements && m.props === loadedMtimes.props && m.builtin === loadedMtimes.builtin && m.wordmark === loadedMtimes.wordmark) return;
  try {
    PROPS = JSON.parse(readFileSync(propsPath, "utf8")).components ?? {};
  } catch {
    PROPS = {};
  }
  const mod = await import(pathToFileURL(manifestPath).href + `?v=${m.manifest}`);
  entries = mod.entries ?? {};
  themes = mod.themes ?? {};
  manifestExports = mod.exports ?? {};

  const tokensSrc = readFileSync(tokensPath, "utf8");
  tokenSpecs = [...tokensSrc.matchAll(/\{\s*name:\s*"([^"]+)",\s*description:\s*"([^"]+)"/g)].map(
    (mm) => ({ name: mm[1], description: mm[2] }),
  );
  wildcardSpecs = [...tokensSrc.matchAll(/\{\s*name:\s*"([^"]+\*)",[^}]*wildcard:\s*\[([^\]]+)\]/g)].map(
    (mm) => ({ prefix: mm[1].replace("*", ""), suffixes: [...mm[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]) }),
  );
  requiredTokens = [
    ...tokensSrc
      .slice(tokensSrc.indexOf("MEY_REQUIRED_TOKENS"), tokensSrc.indexOf("];", tokensSrc.indexOf("MEY_REQUIRED_TOKENS")))
      .matchAll(/"(--mey-[a-z0-9-]+)"/g),
  ].map((mm) => mm[1]);

  const elementsSrc = readFileSync(elementsPath, "utf8");
  ELEMENT_ACCENTS = Object.fromEntries(
    [...elementsSrc.matchAll(/\{ id: "(\w+)", label: "[^"]+", accent: "(#[0-9a-fA-F]+)" \}/g)].map((mm) => [mm[1], mm[2]]),
  );

  DECLARED_SLOTS = new Set();
  (function scanCss(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) scanCss(full);
      else if (e.name.endsWith(".css")) {
        for (const mm of readFileSync(full, "utf8").matchAll(/(--mey-[a-z0-9-]+)\s*:/g)) DECLARED_SLOTS.add(mm[1]);
      }
    }
  })(join(uiRoot, "src"));

  // Component-slot allowlist for pack token checks: vars declared by
  // NON-theme component sheets (plus the base theme every pack extends).
  // A pack may declare L2 tokens or these slots; anything else is outside
  // the button-slots schema pack_check can vouch for.
  SLOT_ALLOWLIST = new Set();
  SLOT_CONSUMED = new Set();
  THEME_VAR_PACKS = {};
  (function scanSlots(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      const inThemes = full.includes(`${join("src", "themes")}`);
      if (e.isDirectory()) {
        if (inThemes && !full.endsWith(join("themes", "base"))) continue;
        scanSlots(full);
        continue;
      }
      if (e.name.endsWith(".css")) {
        const text = readFileSync(full, "utf8");
        for (const mm of text.matchAll(/(--mey-[a-z0-9-]+)\s*:/g)) SLOT_ALLOWLIST.add(mm[1]);
        for (const mm of text.matchAll(/var\(\s*(--mey-[a-z0-9-]+)/g)) SLOT_CONSUMED.add(mm[1]);
      }
    }
  })(join(uiRoot, "src"));
  // How many theme sheets declare each var: slot vocabulary packs share
  // (>= 2 sheets) is schema even when no component sheet consumes it yet;
  // a var declared by exactly one pack and consumed nowhere is that
  // pack's private invention and should be namespaced instead.
  (function scanThemeVars(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) { scanThemeVars(full); continue; }
      if (!e.name.endsWith(".css")) continue;
      const declared = new Set([...readFileSync(full, "utf8").matchAll(/(--mey-[a-z0-9-]+)\s*:/g)].map((mm) => mm[1]));
      for (const name of declared) THEME_VAR_PACKS[name] = (THEME_VAR_PACKS[name] ?? 0) + 1;
    }
  })(join(uiRoot, "src", "themes"));

  // Builtin element modes + nav light surfaces, parsed from builtin.ts.
  // Entry shape is `element: "x", label: "…", modes: [...]`; generic()
  // entries carry no literal modes (the helper is dual-mode by construction).
  BUILTIN_MODES = {};
  BUILTIN_NAV_LIGHT = {};
  {
    const builtinSrc = readFileSync(builtinPath, "utf8");
    for (const mm of builtinSrc.matchAll(/element:\s*"(\w+)",\s*\n\s*label:\s*"[^"]+",\s*\n\s*modes:\s*\[([^\]]+)\]/g)) {
      BUILTIN_MODES[mm[1]] = [...mm[2].matchAll(/"(\w+)"/g)].map((x) => x[1]);
    }
    for (const mm of builtinSrc.matchAll(/(\w+):\s*generic\(/g)) {
      BUILTIN_MODES[mm[1]] = ["dark", "light"];
    }
    for (const el of Object.keys(BUILTIN_MODES)) {
      const at = builtinSrc.indexOf(`  ${el}: {`) >= 0 ? builtinSrc.indexOf(`  ${el}: {`) : builtinSrc.indexOf("WAY_THEME");
      if (at < 0) { BUILTIN_NAV_LIGHT[el] = false; continue; }
      const rest = builtinSrc.slice(at);
      // Entry span ends at the next ELEMENT entry — property keys inside an
      // entry (nav:, extras:, …) share the 2-space indent and must not cut it.
      const PROP_KEYS = new Set(["element", "label", "modes", "tokens", "tokensAlt", "extras", "nav", "components"]);
      let spanEnd = rest.length;
      for (const mm of rest.slice(10).matchAll(/\n {2}(\w+): (?:\{|generic\()/g)) {
        if (!PROP_KEYS.has(mm[1])) { spanEnd = mm.index + 10; break; }
      }
      const span = rest.slice(0, Math.min(spanEnd, 6000));
      BUILTIN_NAV_LIGHT[el] = span.includes("backgroundLight");
    }
  }

  // Component-module registrations (the old hand-mirrored way bag lived in
  // MeyWordmark.tsx): modes registered outside builtin.ts, per element.
  REGISTERED_MODES = {};
  {
    let wordmarkSrc = "";
    try { wordmarkSrc = readFileSync(wordmarkPath, "utf8"); } catch { /* absent — builtin-only */ }
    for (const mm of wordmarkSrc.matchAll(/registerElementTheme\(\{([\s\S]*?)\n\}\);/g)) {
      const el = mm[1].match(/element:\s*"(\w+)"/)?.[1];
      const modes = mm[1].match(/modes:\s*\[([^\]]+)\]/)?.[1];
      if (el && modes) REGISTERED_MODES[el] = [...modes.matchAll(/"(\w+)"/g)].map((x) => x[1]);
    }
  }

  // Root-barrel export names, parsed from src/index.ts. This is what makes
  // "root preferred, subpath only where the barrel does not export the name"
  // checkable instead of vibes: snippets, list import paths, and the
  // validator deep-import rule all derive from this one set.
  ROOT_EXPORTS = new Set();
  {
    const barrel = readFileSync(join(uiRoot, "src/index.ts"), "utf8");
    for (const mm of barrel.matchAll(/export\s*\{([^}]*)\}/g)) {
      for (const part of mm[1].split(",")) {
        const name = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]?.trim();
        if (name) ROOT_EXPORTS.add(name);
      }
    }
  }

  Object.assign(loadedMtimes, m);
  generatedFrom = new Date(m.manifest).toISOString();
}

await loadKit(true);

function isL2Token(name) {
  if (tokenSpecs.some((t) => t.name === name)) return true;
  return wildcardSpecs.some((w) => name.startsWith(w.prefix) && w.suffixes.includes(name.slice(w.prefix.length)));
}

function themeCssVars(cssPath) {
  if (!existsSync(cssPath)) return {};
  const css = readFileSync(cssPath, "utf8");
  const out = {};
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

function componentSlots(name, entry) {
  if (!entry?.css) return [];
  const cssPath = join(uiRoot, "src", entry.css);
  if (!existsSync(cssPath)) return [];
  const found = [...readFileSync(cssPath, "utf8").matchAll(/(--mey-[a-z0-9-]+)\s*:/g)].map((m) => m[1]);
  // Component-owned slots are the non-L2 declarations in the sheet
  // (per-component --mey-button-* or shared --mey-chat-* etc.).
  return [...new Set(found.filter((n) => !isL2Token(n)))];
}

function importPathFor(entry) {
  if (entry?.pkg) return entry.pkg;
  return entry?.subpath ? `@meymatrix/ui/${entry.subpath}` : "@meymatrix/ui";
}

function genKeys() {
  const src = readFileSync(join(uiRoot, "src/brand/keys.gen.ts"), "utf8");
  const block = src.slice(src.indexOf("MEY_COMPONENT_KEYS"), src.indexOf("] as const"));
  return [...block.matchAll(/"(Mey[A-Za-z]+)"/g)].map((m) => m[1]);
}

/* ---------- tools ---------- */

const componentList = ({ category } = {}) => {
  const slots = Object.entries(entries)
    .filter(([, e]) => !category || e.category === category)
    .map(([name, e]) => ({
      name,
      kind: "component",
      category: e.category,
      status: e.status ?? "stable",
      importPath: importPathFor(e),
      rootExported: ROOT_EXPORTS.has(name),
      subpath: e.subpath ?? null,
      css: e.css ?? null,
      unresolved: Boolean(e.unresolved),
      slots: componentSlots(name, e),
    }));
  const others = Object.entries(manifestExports ?? {})
    .filter(([, e]) => !category || e.kind === category)
    .map(([name, e]) => ({
      name,
      kind: e.kind,
      category: e.kind,
      status: "stable",
      importPath: e.subpath ? `@meymatrix/ui/${e.subpath}` : "@meymatrix/ui",
      subpath: e.subpath ?? null,
      css: e.css ?? null,
      unresolved: false,
      slots: componentSlots(name, e),
    }));
  return [...slots, ...others];
};

const REQUIRED_PROPS = {
  MeyDialog: 'open onClose={() => {}} label="Dialog"',
  MeyQR: 'url="https://example.com"',
  MeyStepper: 'steps={[{ value: "a", label: "A", icon: null }]} value="a" onValueChange={() => {}}',
  MeyCountdown: "target={new Date()}",
  MeyEye: 'element="sun"',
  MeyInput: 'aria-label="Field"',
  MeyTextarea: 'aria-label="Field"',
};

function propsHint(name) {
  if (REQUIRED_PROPS[name]) return ` ${REQUIRED_PROPS[name]}`;
  const req = (PROPS[name]?.props ?? []).filter((p) => !p.optional);
  if (!req.length) return "";
  const hint = (p) => {
    const t = String(p.type ?? "");
    if (/\[\]|Array</.test(t)) return "={[]}";
    if (t.includes("string")) return '="…"';
    if (t.includes("number")) return "={0}";
    if (t.includes("boolean")) return "={true}";
    if (t.includes("=>")) return "={() => {}}";
    return "={…}";
  };
  return req.map((p) => ` ${p.name}${p.name === "children" ? "" : hint(p)}`).join("");
}

function usageSnippet(name, entry, theme) {
  // One import voice: root barrel when the name is exported there, the
  // defined subpath otherwise (print/axial families, editor package...).
  const path = entry.pkg ? entry.pkg : ROOT_EXPORTS.has(name) ? "@meymatrix/ui" : importPathFor(entry);
  const props = propsHint(name);
  const jsx = `<${name}${props}>…</${name}>`;
  return {
    usage: `import { ${name} } from "${path}";\n\n${jsx}`,
    themeUsage:
      path === "@meymatrix/ui"
        ? `import { ${name}, MeyTheme } from "@meymatrix/ui";\n\n<MeyTheme theme="${theme}">\n  ${jsx}\n</MeyTheme>`
        : `import { ${name} } from "${path}";\nimport { MeyTheme } from "@meymatrix/ui";\n\n<MeyTheme theme="${theme}">\n  ${jsx}\n</MeyTheme>`,
  };
}

/* Props-interface source cap (round 16): the ~2,500-char excerpt agents
 * used to get truncated prop unions/JSDoc they need. The full
 * `export interface MeyXProps { … }` text now rides along in
 * mey_component, capped well above any current interface (12k) so
 * payloads stay sane; `propsInterfaceTruncated` marks the rare slice. */
const PROPS_INTERFACE_CAP = 12000;
function propsInterfaceSource(name) {
  const file = PROPS[name]?.file;
  if (!file) return null;
  const path = join(uiRoot, file);
  if (!existsSync(path)) return null;
  const src = readFileSync(path, "utf8");
  const m = new RegExp(`export (?:interface|type) ${name}Props\\b`).exec(src);
  if (!m) return null;
  const open = src.indexOf("{", m.index);
  if (open < 0) return null;
  let depth = 0;
  let end = open;
  for (; end < src.length; end++) {
    if (src[end] === "{") depth++;
    else if (src[end] === "}") {
      depth--;
      if (depth === 0) { end++; break; }
    }
  }
  const text = src.slice(m.index, end).trim();
  if (text.length <= PROPS_INTERFACE_CAP) return { propsInterface: text };
  return {
    propsInterface: text.slice(0, PROPS_INTERFACE_CAP) + "\n/* …propsInterface truncated at 12000 chars — read the source file for the rest… */",
    propsInterfaceTruncated: true,
  };
}

function componentDetail(name, theme = "porcelain") {
  const entry = entries[name];
  if (!entry) {
    const other = (manifestExports ?? {})[name];
    if (other) {
      return {
        name,
        kind: other.kind,
        importPath: other.subpath ? `@meymatrix/ui/${other.subpath}` : "@meymatrix/ui",
        subpath: other.subpath ?? null,
        css: other.css ?? null,
        props: PROPS[name]?.props ?? [],
        ...(propsInterfaceSource(name) ?? {}),
        slots: componentSlots(name, other),
        ...usageSnippet(name, other, theme),
      };
    }
    return { error: `unknown component ${name}`, known: [...Object.keys(entries), ...Object.keys(manifestExports ?? {})].sort() };
  }
  const path = importPathFor(entry);
  const { category, subpath, css, status, unresolved, pkg } = entry;
  return {
    name,
    kind: "component",
    category,
    subpath: subpath ?? null,
    css: css ?? null,
    status: status ?? "stable",
    ...(unresolved ? { unresolved: true } : {}),
    ...(pkg ? { pkg } : {}),
    importPath: path,
    rootExported: ROOT_EXPORTS.has(name),
    props: PROPS[name]?.props ?? [],
    ...(propsInterfaceSource(name) ?? {}),
    ...(PROPS[name]?.extends ? { propsExtends: PROPS[name].extends } : {}),
    slots: componentSlots(name, entry),
    ...usageSnippet(name, entry, theme),
  };
}

const themeList = () =>
  Object.entries(themes).map(([id, t]) => ({ id, ...t }));

function themeBlocks(id, cssPath) {
  const empty = { canonical: {}, dark: {}, light: {}, scheme: {} };
  if (!existsSync(cssPath)) return empty;
  const css = readFileSync(cssPath, "utf8");
  const out = { canonical: {}, dark: {}, light: {}, scheme: {} };
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1];
    const body = m[2];
    const vars = themeCssVarsFromText(body);
    const scheme = body.match(/color-scheme:\s*(\w+)/)?.[1];
    const themeSel = `[data-mey-theme="${id}"]`;
    let bucket = null;
    if (selector.includes(`${themeSel}[data-mey-mode="dark"]`)) bucket = "dark";
    else if (selector.includes(`${themeSel}[data-mey-mode="light"]`)) bucket = "light";
    else if (selector.includes(themeSel)) bucket = "canonical";
    else if (id === "base" && selector.includes(":where(:root)")) bucket = "canonical";
    if (!bucket) continue;
    Object.assign(out[bucket], vars);
    if (scheme) out.scheme[bucket] = scheme;
  }
  return out;
}

function themeCssVarsFromText(text) {
  const out = {};
  for (const m of text.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

/** Base tokens split by the light-OS media block: root vars apply to both
 * modes; the media block's source-palette overrides apply to light only.
 * (themeCssVars alone lets the later media values overwrite root values
 * for every mode — the bug that made dark source pairs read light.) */
function baseVarsSplit() {
  const text = readFileSync(join(uiRoot, "src/themes/base/theme.css"), "utf8");
  const at = text.indexOf("@media (prefers-color-scheme: light)");
  return {
    root: themeCssVarsFromText(at >= 0 ? text.slice(0, at) : text),
    lightSrc: at >= 0 ? themeCssVarsFromText(text.slice(at)) : {},
  };
}

function themeDetail(id) {
  const t = themes[id];
  if (!t) return { error: `unknown theme ${id}`, known: Object.keys(themes).sort() };
  const { root: base, lightSrc } = baseVarsSplit();
  const { canonical, dark, light, scheme } = themeBlocks(id, join(uiRoot, t.css));
  const tokens = { ...base, ...canonical };
  let darkTokens = null;
  if (Object.keys(dark).length) darkTokens = { ...tokens, ...dark };
  else if (scheme.canonical === "dark") darkTokens = tokens;
  const lightTokens = { ...base, ...lightSrc, ...canonical, ...(Object.keys(light).length ? light : {}) };
  return { id, ...t, tokens, darkTokens, lightTokens, declared: { canonical, dark, light } };
}

function validate(file) {
  // Scoped mode: when a file is given, only file-local issues fail the
  // check (`ok`/`issues`). Whole-kit findings (manifest/gen freshness,
  // base + theme tokens, package exports, font/fixture warnings) ride
  // along separately as `globalIssues`/`globalWarnings` — a per-file
  // lint must never fail because an unrelated theme is broken.
  const scoped = !!file;
  const fileIssueSet = new Set();
  const globalIssueSet = new Set();
  const fileIssues = [];
  const globalIssues = [];
  const push = (msg) => { if (!fileIssueSet.has(msg)) { fileIssueSet.add(msg); fileIssues.push(msg); } };
  const pushGlobal = (msg) => { if (!globalIssueSet.has(msg)) { globalIssueSet.add(msg); globalIssues.push(msg); } };
  const warnings = [];
  const globalWarnings = [];
  const warnGlobal = (msg) => { globalWarnings.push(msg); };
  const manifestKeys = Object.keys(entries).sort();
  const generated = genKeys().sort();
  if (JSON.stringify(manifestKeys) !== JSON.stringify(generated)) {
    const onlyManifest = manifestKeys.filter((k) => !generated.includes(k));
    const onlyGen = generated.filter((k) => !manifestKeys.includes(k));
    pushGlobal(`manifest entries and src/brand/keys.gen.ts disagree (only in manifest: ${onlyManifest.join(", ") || "—"}; only in keys.gen.ts: ${onlyGen.join(", ") || "—"}) — run pnpm --filter @meymatrix/ui gen`);
  }
  const baseCss = themeCssVars(join(uiRoot, "src/themes/base/theme.css"));
  for (const token of requiredTokens) {
    if (!(token in baseCss)) pushGlobal(`base theme does not define required token ${token}`);
  }
  for (const [id, t] of Object.entries(themes)) {
    const cssPath = join(uiRoot, t.css);
    if (!existsSync(cssPath)) {
      pushGlobal(`theme ${id} css missing at ${t.css}`);
      continue;
    }
    for (const name of Object.keys(themeCssVars(cssPath))) {
      if (name.startsWith(`--${id}-`) || name.startsWith(`--mey-${id}-`)) {
        // Pack-namespaced private vars are the pack's own implementation
        // detail (e.g. --flare-r1 pool radii) — warn-note, never an error.
        warnGlobal(`theme ${id} declares pack-private token ${name} (namespaced private var — allowed, not portable)`);
      } else if (!isL2Token(name) && !DECLARED_SLOTS.has(name)) {
        pushGlobal(`theme ${id} declares non-schema token ${name}`);
      }
    }
  }
  if (file) {
    const abs = file.startsWith("/") ? file : join(citadelRoot, file);
    if (!existsSync(abs)) {
      push(`file not found: ${file}`);
    } else {
      const src = readFileSync(abs, "utf8");
      for (const m of src.matchAll(/(--mey-[a-z0-9-]+)/g)) {
        const name = m[1];
        if (!isL2Token(name) && !DECLARED_SLOTS.has(name)) {
          push(`${file}: unknown token ${name} (not in L2 schema or any component stylesheet)`);
        }
      }
      if (/["']--color-accent["']\s*:/.test(src)) push(`${file}: sets legacy --color-accent — write L2 (--mey-accent) instead`);
      for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*"@meymatrix\/ui\/([a-z0-9/-]+)"/g)) {
        const sub = m[2];
        if (sub === "theme" || sub.startsWith("themes/")) continue;
        const names = m[1]
          .split(",")
          .map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]?.trim())
          .filter(Boolean);
        const rootNames = names.filter((n) => ROOT_EXPORTS.has(n));
        if (rootNames.length) {
          push(`${file}: imports ${rootNames.join(", ")} from "@meymatrix/ui/${sub}" — prefer the root "@meymatrix/ui" barrel (subpaths only for names it does not export)`);
        }
      }
    }
  }
  // Registration completeness: every manifest theme must be importable.
  try {
    const pkg = JSON.parse(readFileSync(join(uiRoot, "package.json"), "utf8"));
    for (const id of Object.keys(themes)) {
      if (!pkg.exports?.[`./themes/${id}`]) pushGlobal(`theme ${id} has no "./themes/${id}" package export — apps cannot import it`);
    }
  } catch { /* package.json unreadable — gen/test layers will surface it */ }
  // Font-load warnings: pack font families nobody loads fall back silently.
  try {
    const loaded = loadedFontFamilies();
    for (const [id, t] of Object.entries(themes)) {
      const cssPath = join(uiRoot, t.css);
      if (!existsSync(cssPath)) continue;
      const src = readFileSync(cssPath, "utf8");
      const fams = new Set();
      for (const decl of src.split(";")) {
        if (!decl.includes("--mey-font-")) continue;
        const q = decl.match(/"([^"]+)"/);
        if (q) fams.add(q[1]);
      }
      for (const fam of fams) {
        if (!loaded.has(fam)) warnGlobal(`theme ${id} names font "${fam}" but @meymatrix/font/css does not load it — silent fallback`);
      }
    }
  } catch { /* font package unreadable — warning only */ }
  // Fixture coverage: a manifest component nobody mentions on the
  // theme-check page/demos has no visual fixture (warning, not error).
  try {
    const tcDir = join(citadelRoot, "meymatrix/dev/src/app/showcase/theme-check");
    const tcText = ["page.tsx", "demos.tsx"].map((f) => {
      const p = join(tcDir, f);
      return existsSync(p) ? readFileSync(p, "utf8") : "";
    }).join("\n");
    if (tcText) {
      for (const name of Object.keys(entries).sort()) {
        if (!tcText.includes(name)) warnGlobal(`component ${name} has no theme-check fixture mention (meymatrix/dev theme-check page/demos)`);
      }
    }
  } catch { /* theme-check page unreadable — warning only */ }
  const issues = scoped ? fileIssues : [...globalIssues, ...fileIssues];
  const allWarnings = scoped ? warnings : [...warnings, ...globalWarnings];
  return {
    ok: issues.length === 0,
    issues,
    ...(scoped && globalIssues.length ? { globalIssues } : {}),
    ...(allWarnings.length ? { warnings: allWarnings } : {}),
    ...(scoped && globalWarnings.length ? { globalWarnings } : {}),
    generatedFrom,
    // Host MCP catalogs freeze at session start: agents compare this
    // hash/count against their visible tools to self-detect staleness
    // (then use the stdio fallback recipe from the meymatrix-ui skill).
    catalog: { tools: TOOLS.length, hash: createHash("sha256").update(TOOLS.map((t) => t.name).join(",")).digest("hex").slice(0, 12) },
  };
}

const starter = () => {
  const read = (rel) => {
    const p = join(citadelRoot, rel);
    return existsSync(p) ? readFileSync(p, "utf8") : null;
  };
  return {
    globalsCss: read("templates/app/src/app/globals.css"),
    nextConfig: read("templates/app/next.config.ts"),
    shell: read("templates/app/src/components/AppShell.tsx"),
    note: "Copy these verbatim, then swap the theme pack in both globals.css and AppShell. The @source path is depth-relative: ../../../meymatrix/ui/src assumes the app sits at citadel/<app>/src/app (depth 1); adjust for citadel/<dir>/app layouts.",
  };
};

function hexRgb(v) {
  if (typeof v !== "string") return null;
  const m = v.trim().match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function contrastRatio(a, b) {
  const lum = (rgb) => {
    const f = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  };
  const [x, y] = [a, b].map((v) => { const rgb = hexRgb(v); return rgb ? lum(rgb) : null; });
  if (x === null || y === null) return null;
  const [hi, lo] = x > y ? [x, y] : [y, x];
  return (hi + 0.05) / (lo + 0.05);
}

/** The 10 WCAG pairs pack_check scores — drafts reuse the same list so a
 * draft's contrast table and the pack's verdict never disagree. */
const CONTRAST_PAIRS = [
  ["--mey-text", "--mey-bg"],
  ["--mey-text", "--mey-surface"],
  ["--mey-text-muted", "--mey-bg"],
  ["--mey-accent-ink", "--mey-accent"],
  ["--mey-highlight-ink", "--mey-highlight"],
  ["--mey-source-plain", "--mey-bg"],
  ["--mey-source-key", "--mey-bg"],
  ["--mey-source-string", "--mey-bg"],
  ["--mey-source-type", "--mey-bg"],
  ["--mey-source-fn", "--mey-bg"],
];

function contrastTable(vals) {
  return CONTRAST_PAIRS.map(([fg, bg]) => {
    const ratio = contrastRatio(vals[fg], vals[bg]);
    return {
      pair: `${fg} on ${bg}`,
      ratio: ratio === null ? null : Number(ratio.toFixed(2)),
      pass: ratio === null ? null : ratio >= 4.5,
    };
  });
}

function themeDraft(a = {}) {
  const id = a.id ?? "draft";
  if (themes[id]) return { error: `theme ${id} already exists` };
  if (ELEMENT_ACCENTS[id]) return { error: `id "${id}" collides with the ${id} element identity — pick a voice word` };
  const modes = [...new Set(a.modes?.length ? a.modes : ["light"])];
  if (modes.some((mm) => mm !== "light" && mm !== "dark")) {
    return { error: `unknown mode in [${modes.join(", ")}] (known: light, dark)` };
  }
  const identity = a.identity ?? "none";
  if (identity !== "none" && identity !== "any" && identity !== "way" && !ELEMENT_ACCENTS[identity]) {
    return { error: `unknown identity "${identity}" (known: ${[...Object.keys(ELEMENT_ACCENTS), "way"].join(", ")})` };
  }
  const v = (key, fallback) => a[key] ?? fallback;
  const seed = a.identityAccent ?? ELEMENT_ACCENTS[identity] ?? "#737373";
  const block = (selector, scheme, vals) =>
    `${selector} {\n  color-scheme: ${scheme};\n${Object.entries(vals)
      .map(([k, val]) => `  ${k}: ${val};`)
      .join("\n")}\n}`;
  // Round 15: after substitution, assert a requested light bg actually
  // landed in the LIGHT block. Crib substitution can voice it into the
  // canonical block instead, and single-mode drafts have no light block
  // at all — both failed silently (light values checked against dark CSS).
  const expectedLightBg = () => {
    if (a.lightBg !== undefined) return a.lightBg;
    if (a.modes?.length && modes[0] === "light" && a.bg !== undefined) return a.bg;
    return undefined;
  };
  const lightBlockBg = (cssText, canonMode) => {
    const re = new RegExp(`\\[data-mey-theme="${id}"\\](\\[data-mey-mode="([a-z]+)"\\])?\\s*\\{`, "g");
    let m;
    let found;
    while ((m = re.exec(cssText)) !== null) {
      const mode = m[2] ?? canonMode;
      if (mode !== "light") continue;
      const end = cssText.indexOf("\n}", m.index);
      const seg = end === -1 ? cssText.slice(m.index) : cssText.slice(m.index, end);
      const bg = seg.match(/--mey-bg:\s*([^;]+);/)?.[1]?.trim();
      if (bg !== undefined) found = bg;
    }
    return found;
  };
  const lightBgWarning = (cssText, canonMode) => {
    const expected = expectedLightBg();
    if (expected === undefined) return null;
    const actual = lightBlockBg(cssText, canonMode);
    if (actual !== undefined && actual.toLowerCase() === String(expected).trim().toLowerCase()) return null;
    return `light bg "${expected}" did not land in the light block (found ${actual ? `"${actual}"` : "no light block"}) — check modes/canonicalMode ("${canonMode}"): the value was likely voiced into the canonical block or dropped with a single-mode draft`;
  };
  const light = {
    "--mey-bg": v("bg", "#faf8f6"),
    "--mey-surface": v("surface", "#ffffff"),
    "--mey-surface-muted": v("surfaceMuted", "#f3edea"),
    "--mey-overlay": v("surface", "#ffffff"),
    "--mey-line": v("line", "#e8d5d0"),
    "--mey-line-strong": v("lineStrong", v("line", "#e8d5d0")),
    "--mey-shadow": v("shadow", "0 16px 48px rgba(26, 11, 11, 0.12)"),
    "--mey-text": v("text", "#1a0b0b"),
    "--mey-text-muted": v("textMuted", "#6f5a58"),
    "--mey-text-contrast": v("accentInk", "#ffffff"),
    "--mey-accent": a.accent ?? `var(--mey-element-accent, ${seed})`,
    "--mey-accent-ink": v("accentInk", "#ffffff"),
    "--mey-accent2": v("accent2", a.accent ?? seed),
    "--mey-highlight": v("highlight", v("surfaceMuted", "#f3edea")),
    "--mey-highlight-ink": v("highlightInk", v("text", "#1a0b0b")),
    "--mey-ring": v("ring", a.accent ?? seed),
    "--mey-danger": v("danger", "#dc2626"),
    "--mey-element-accent": seed,
    "--mey-radius-md": v("radiusMd", "0.625rem"),
    "--mey-font-heading": v("fontHeading", '"Inter", system-ui, sans-serif'),
    "--mey-font-body": v("fontBody", '"Inter", system-ui, sans-serif'),
    "--mey-font-label": v("fontLabel", v("fontHeading", '"Inter", system-ui, sans-serif')),
    "--mey-font-logo": v("fontLogo", v("fontHeading", '"Inter", system-ui, sans-serif')),
    "--mey-font-hero": v("fontHero", v("fontHeading", '"Inter", system-ui, sans-serif')),
    "--mey-font-mono": v("fontMono", "ui-monospace, monospace"),
  };
  const dark = {
    "--mey-bg": "#0a0a0a",
    "--mey-surface": "#141414",
    "--mey-surface-muted": "#262626",
    "--mey-overlay": "#141414",
    "--mey-line": "rgba(255, 255, 255, 0.1)",
    "--mey-line-strong": "rgba(255, 255, 255, 0.15)",
    "--mey-shadow": "0 16px 48px rgba(0, 0, 0, 0.5)",
    "--mey-text": "#fafafa",
    "--mey-text-muted": "#a3a3a3",
    "--mey-text-contrast": "#0a0a0a",
    "--mey-accent-ink": "#ffffff",
    "--mey-highlight": "#262626",
    "--mey-highlight-ink": "#fafafa",
    "--mey-danger": "#e04a4a",
  };
  // Caller overrides win over mode defaults for whichever block they land in.
  // Map caller parameter names to token names — spreading the raw picked
  // params would emit invalid `bg: ...` lines and leave dark defaults live.
  const TOKEN_FOR = {
    bg: "--mey-bg", surface: "--mey-surface", surfaceMuted: "--mey-surface-muted",
    line: "--mey-line", lineStrong: "--mey-line-strong", shadow: "--mey-shadow",
    text: "--mey-text", textMuted: "--mey-text-muted", accentInk: "--mey-accent-ink",
    highlight: "--mey-highlight", highlightInk: "--mey-highlight-ink", danger: "--mey-danger",
  };
  const overrides = Object.fromEntries(
    Object.entries(TOKEN_FOR).filter(([k]) => a[k] !== undefined).map(([k, t]) => [t, a[k]]),
  );
  // Per-mode palettes: light*/dark* params win over the main params in
  // their own block (dark-first packs previously needed hand-restructuring).
  const MODE_SUFFIXES = ["Bg", "Surface", "SurfaceMuted", "Line", "LineStrong", "Shadow", "Text", "TextMuted", "AccentInk", "Highlight", "HighlightInk", "Danger"];
  const pickMode = (prefix) => {
    const out = {};
    for (const suf of MODE_SUFFIXES) {
      const param = prefix + suf;
      const token = TOKEN_FOR[suf.charAt(0).toLowerCase() + suf.slice(1)];
      if (a[param] !== undefined && token) out[token] = a[param];
    }
    if (a[prefix + "Accent"] !== undefined) out["--mey-accent"] = a[prefix + "Accent"];
    if (a[prefix + "Accent2"] !== undefined) out["--mey-accent2"] = a[prefix + "Accent2"];
    return out;
  };
  const extra = (vals) => {
    const out = { ...vals };
    if (a.accent2) out["--mey-accent2"] = a.accent2;
    if (a.radiusMd) out["--mey-radius-md"] = a.radiusMd;
    if (a.fontHeading) out["--mey-font-heading"] = a.fontHeading;
    if (a.fontBody) out["--mey-font-body"] = a.fontBody;
    if (a.fontLabel) out["--mey-font-label"] = a.fontLabel;
    if (a.fontLogo) out["--mey-font-logo"] = a.fontLogo;
    if (a.fontHero) out["--mey-font-hero"] = a.fontHero;
    if (a.fontMono) out["--mey-font-mono"] = a.fontMono;
    return out;
  };
  const lightBlock = extra({ ...light, ...pickMode("light") });
  const darkPick = pickMode("dark");
  const darkBlock = extra({
    ...dark,
    ...overrides,
    ...darkPick,
    "--mey-accent": darkPick["--mey-accent"] ?? a.accent ?? `var(--mey-element-accent, ${seed})`,
    "--mey-ring": a.ring ?? darkPick["--mey-accent"] ?? a.accent ?? seed,
    "--mey-accent2": darkPick["--mey-accent2"] ?? v("accent2", a.accent ?? seed),
    "--mey-element-accent": seed,
    "--mey-radius-md": v("radiusMd", "0.625rem"),
    "--mey-font-heading": v("fontHeading", '"Inter", system-ui, sans-serif'),
    "--mey-font-body": v("fontBody", '"Inter", system-ui, sans-serif'),
    "--mey-font-label": v("fontLabel", v("fontHeading", '"Inter", system-ui, sans-serif')),
    "--mey-font-logo": v("fontLogo", v("fontHeading", '"Inter", system-ui, sans-serif')),
    "--mey-font-hero": v("fontHero", v("fontHeading", '"Inter", system-ui, sans-serif')),
    "--mey-font-mono": v("fontMono", "ui-monospace, monospace"),
  });
  // Canonical = modes[0]. Its values go in the plain [data-mey-theme] block
  // under its own color-scheme (dark-first packs like neutral/vapor depend
  // on this); the other mode, if any, overrides via [data-mey-mode].
  const canonical = modes[0];
  const other = modes.find((mm) => mm !== canonical);
  const valuesFor = (mode) => (mode === "dark" ? darkBlock : lightBlock);
  const parts = [];
  if (!other) {
    const sel = canonical === "dark" ? `[data-mey-theme="${id}"][data-mey-mode="dark"]` : `[data-mey-theme="${id}"]`;
    parts.push(block(sel, canonical, valuesFor(canonical)));
  } else {
    parts.push(block(`[data-mey-theme="${id}"]`, canonical, valuesFor(canonical)));
    parts.push(block(`[data-mey-theme="${id}"][data-mey-mode="${other}"]`, other, valuesFor(other)));
  }
  const inspireUrls = [...(a.inspire?.urls ?? []), ...(a.inspireUrls ?? [])].map(String);
  const inspireImages = [...(a.inspire?.images ?? []), ...(a.inspireImages ?? [])].map(String);
  const inspireHeader = [...inspireUrls.map((u) => `/* inspire: ${u} */`), ...inspireImages.map((f) => `/* inspire-ref: ${f} */`)].join("\n");
  // Crib mode: clone an existing pack's structure + voice rules verbatim,
  // substituting only the tokens the caller provided. (Round 8: agents
  // hand-cloned packs from five cat-ed exemplars because the generic
  // draft carried no voices.)
  if (a.crib) {
    const cribPack = themes[a.crib];
    if (!cribPack) return { error: `unknown crib pack "${a.crib}" (known: ${Object.keys(themes).sort().join(", ")})` };
    const cribCssPath = join(uiRoot, cribPack.css);
    if (!existsSync(cribCssPath)) return { error: `crib pack css missing at ${cribPack.css}` };
    let css = readFileSync(cribCssPath, "utf8");
    // Original crib declarations per var — the leak check below compares
    // the finished draft against these (a substituted token whose crib
    // value still appears anywhere in the clone leaked through).
    const cribOrigDecls = new Map();
    for (const dm of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
      const s = cribOrigDecls.get(dm[1]) ?? new Set();
      s.add(dm[2].trim());
      cribOrigDecls.set(dm[1], s);
    }
    // Per-block substitution (round 11 fix): the old flat map let the
    // last mode processed overwrite every block, and the crib's
    // [data-mey-theme] selector was never renamed to the new pack.
    // Main (unprefixed) palette params voice ONE block only (round 13:
    // they were copied into every block, clobbering the other mode's
    // values). Round 14: that target is the caller's modes[0] when modes
    // were passed, else the crib's canonical block. Round 18: a requested
    // modes[0] that differs from the crib's canonical mode rewrites the
    // plain block to carry it (body swap below); a crib with no such
    // mode block hard-errors.
    // Accent/radius/fonts are global unless a per-mode param
    // (lightAccent, darkBg, …) overrides them in that mode's block.
    const paletteSubs = {};
    for (const [k, tok] of Object.entries(TOKEN_FOR)) if (a[k] !== undefined) paletteSubs[tok] = a[k];
    const globalSubs = {};
    if (a.accent) globalSubs["--mey-accent"] = a.accent;
    if (a.accent2) globalSubs["--mey-accent2"] = a.accent2;
    if (a.radiusMd) globalSubs["--mey-radius-md"] = a.radiusMd;
    if (a.fontHeading) globalSubs["--mey-font-heading"] = a.fontHeading;
    if (a.fontBody) globalSubs["--mey-font-body"] = a.fontBody;
    if (a.fontLabel) globalSubs["--mey-font-label"] = a.fontLabel;
    if (a.fontLogo) globalSubs["--mey-font-logo"] = a.fontLogo;
    if (a.fontHero) globalSubs["--mey-font-hero"] = a.fontHero;
    if (a.fontMono) globalSubs["--mey-font-mono"] = a.fontMono;
    const modeSubs = { light: pickMode("light"), dark: pickMode("dark") };
    const cribCanonical = cribPack.modes[0];
    const paletteTarget = a.modes?.length ? modes[0] : cribCanonical;
    // Round 18: honour a requested modes[0] as canonical by swapping the
    // plain token block's body with the requested mode's block body (the
    // plain block then carries the requested mode's values + its own
    // color-scheme; the mode block carries the crib-canonical values).
    // When the crib has no such block this is unanswerable — hard-error
    // instead of silently voicing the wrong block (the Round 14 warning
    // this replaces).
    let effectiveCanonical = cribCanonical;
    const doSwap = paletteTarget !== cribCanonical;
    if (doSwap) {
      const hasBlock = (re) => {
        const mm = re.exec(css);
        if (!mm) return false;
        const open = css.indexOf("{", mm.index);
        return open >= 0 && css.indexOf("\n}", open) >= 0;
      };
      const plainOk = hasBlock(new RegExp(`\\[data-mey-theme="${a.crib}"\\]\\s*\\{`));
      const targetOk = hasBlock(new RegExp(`\\[data-mey-theme="${a.crib}"\\]\\[data-mey-mode="${paletteTarget}"\\]\\s*\\{`));
      if (!plainOk || !targetOk) {
        return { error: `crib "${a.crib}" has no ${paletteTarget} token block to make canonical (crib modes: ${cribPack.modes.join(", ")}) — omit modes, request modes starting with "${cribCanonical}", or crib a dual-mode pack` };
      }
      effectiveCanonical = paletteTarget;
    }
    const subsForMode = (mode) => {
      const modeSub = modeSubs[mode] ?? {};
      const subs = { ...(mode === paletteTarget ? paletteSubs : {}), ...globalSubs, ...modeSub };
      // Derive ring + element-accent from the block's effective accent
      // instead of leaking the crib's hexes (round 13).
      const effAccent = modeSub["--mey-accent"] ?? a.accent;
      if (a.ring) subs["--mey-ring"] = a.ring;
      else if (effAccent) subs["--mey-ring"] = effAccent;
      if (a.identityAccent) subs["--mey-element-accent"] = a.identityAccent;
      else if (effAccent) subs["--mey-element-accent"] = effAccent;
      return subs;
    };
    const applySubs = (segment, subs) => {
      let out = segment;
      const isTokenBlock = /^\s*\{/.test(segment);
      for (const [tok, val] of Object.entries(subs)) {
        const re = new RegExp(`(${tok.replace(/-/g, "\\-")}:\\s*)[^;]+;`, "g");
        if (re.test(out)) {
          out = out.replace(re, `$1${val};`);
        } else if (isTokenBlock) {
          // Crib block lacks this token (e.g. geist has no --mey-font-mono):
          // insert it so caller fonts actually land instead of vanishing.
          out = out.replace(/^(\s*\{\n)/, `$1  ${tok}: ${val};\n`);
        }
      }
      return out;
    };
    const headerRe = new RegExp(`\\[data-mey-theme="${a.crib}"\\](\\[data-mey-mode="([a-z]+)"\\])?`, "g");
    let rebuilt = "";
    let lastIdx = 0;
    let m;
    const blockTokens = {};
    while ((m = headerRe.exec(css)) !== null) {
      const blockEnd = css.indexOf("\n}", m.index);
      if (blockEnd === -1) break;
      const mode = m[2] ?? cribCanonical;
      const subsHere = subsForMode(mode);
      rebuilt += css.slice(lastIdx, m.index);
      const header = m[0].replace(`data-mey-theme="${a.crib}"`, `data-mey-theme="${id}"`);
      const segment = css.slice(m.index + m[0].length, blockEnd);
      const substituted = applySubs(segment, subsHere);
      rebuilt += header + substituted;
      const toks = {};
      for (const dm of substituted.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) toks[dm[1]] = dm[2].trim();
      blockTokens[mode] = { ...(blockTokens[mode] ?? {}), ...toks };
      lastIdx = blockEnd;
    }
    rebuilt += css.slice(lastIdx);
    css = rebuilt
      .replaceAll(`data-mey-theme="${a.crib}"`, `data-mey-theme="${id}"`)
      .replaceAll(`.${a.crib}-`, `.${id}-`);
    // Round 18 swap (post-substitution): bodies were voiced under their
    // original headers; exchanging the plain and requested-mode token
    // block bodies makes the requested mode canonical in the plain
    // block (color-scheme travels with the body).
    if (doSwap) {
      const findBlock = (re) => {
        const mm = re.exec(css);
        if (!mm) return null;
        const open = css.indexOf("{", mm.index);
        const close = css.indexOf("\n}", open);
        return open < 0 || close < 0 ? null : { start: mm.index, open, close };
      };
      const plainB = findBlock(new RegExp(`\\[data-mey-theme="${id}"\\]\\s*\\{`));
      const targetB = findBlock(new RegExp(`\\[data-mey-theme="${id}"\\]\\[data-mey-mode="${paletteTarget}"\\]\\s*\\{`));
      if (plainB && targetB) {
        const first = plainB.start < targetB.start ? plainB : targetB;
        const second = plainB.start < targetB.start ? targetB : plainB;
        const firstBody = css.slice(first.open, first.close);
        const secondBody = css.slice(second.open, second.close);
        css = css.slice(0, first.open) + secondBody + css.slice(first.close, second.open) + firstBody + css.slice(second.close);
        // The secondary header must name the OTHER mode now (its body is
        // the former canonical values).
        const secHeaderRe = new RegExp(`(\\[data-mey-theme="${id}"\\])\\[data-mey-mode="${paletteTarget}"\\](\\s*\\{)`);
        css = css.replace(secHeaderRe, `$1[data-mey-mode="${cribCanonical}"]$2`);
        const swapToks = blockTokens[cribCanonical];
        blockTokens[cribCanonical] = blockTokens[paletteTarget];
        blockTokens[paletteTarget] = swapToks;
      }
    }
    // Rename the crib pack id/label inside comments too (selectors above;
    // the provenance header added below keeps the crib name on purpose).
    const cribLabel = cribPack.label;
    const newLabel = id.charAt(0).toUpperCase() + id.slice(1);
    css = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
      comment
        .replace(new RegExp(`\\b${a.crib}\\b`, "g"), id)
        .replace(new RegExp(`\\b${cribLabel}\\b`, "g"), newLabel),
    );
    // Round 17 comment hygiene: crib header comments carry the crib's
    // own claims (palette hexes, "pack_check warningCount stays 0",
    // builtin-bag notes, inspire refs renamed to paths that do not
    // exist for the new pack) — copied verbatim into a renamed draft
    // they become false statements about the new pack. Strip the
    // leading header comment block outright and neutralise any
    // remaining comment asserting a pack_check outcome; the crib
    // provenance line added below is the only header kept. Caller
    // inspire refs still land via inspireHeader above it.
    css = css.replace(/^\s*(?:\/\*[\s\S]*?\*\/\s*)+/, "");
    css = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
      /warningCount|pack_check/i.test(comment) ? "" : comment,
    );
    const subs = { ...paletteSubs, ...globalSubs, ...modeSubs.light, ...modeSubs.dark };
    const cribWarnings = [];
    const cribContrast = {};
    for (const mode of Object.keys(blockTokens)) {
      const table = contrastTable(blockTokens[mode]);
      cribContrast[mode] = table;
      for (const entry of table) {
        if (entry.pass === false) cribWarnings.push(`${mode} mode: ${entry.pair} is ${entry.ratio.toFixed(2)}:1 (WCAG AA needs 4.5:1) — pack_check will fail this pair`);
      }
    }
    const lbw = lightBgWarning(css, effectiveCanonical);
    if (lbw) cribWarnings.push(lbw);
    // Crib-token leak warning: list every var the caller asked to
    // substitute that SURVIVED unsubstituted — either its crib value
    // still appears in the finished draft (token blocks or cloned voice
    // rules), or it never landed because the crib has no block for that
    // mode (e.g. lightBg against a dark-only crib). Callers must not
    // ship a draft silently wearing the crib's palette. The per-block
    // value check is skipped on the round-18 swap path (blockTokens are
    // exchanged there); the whole-draft declaration scan still applies.
    const unsubstituted = new Set();
    const intendedVals = new Map();
    for (const mode of ["light", "dark"]) {
      for (const [tok, val] of Object.entries(subsForMode(mode))) {
        const s = intendedVals.get(tok) ?? new Set();
        s.add(String(val).trim());
        intendedVals.set(tok, s);
      }
    }
    const finalDecls = new Map();
    for (const dm of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
      const s = finalDecls.get(dm[1]) ?? new Set();
      s.add(dm[2].trim());
      finalDecls.set(dm[1], s);
    }
    for (const [tok, wanted] of intendedVals.entries()) {
      const finals = finalDecls.get(tok) ?? new Set();
      const leaked = [...(cribOrigDecls.get(tok) ?? [])].some((orig) => !wanted.has(orig) && finals.has(orig));
      if (leaked) unsubstituted.add(tok);
    }
    if (!doSwap) {
      for (const mode of ["light", "dark"]) {
        const modeSub = subsForMode(mode);
        if (!Object.keys(modeSubs[mode] ?? {}).length && mode !== paletteTarget) continue;
        const toks = blockTokens[mode];
        if (!toks) {
          for (const tok of Object.keys(modeSub)) unsubstituted.add(tok);
          continue;
        }
        for (const [tok, val] of Object.entries(modeSub)) {
          if (toks[tok] !== String(val).trim()) unsubstituted.add(tok);
        }
      }
    }
    const unsubstitutedCribVars = [...unsubstituted].sort();
    if (unsubstitutedCribVars.length) {
      cribWarnings.push(`crib token(s) survived unsubstituted (crib "${a.crib}" values still in the draft, or no block for that mode): ${unsubstitutedCribVars.join(", ")} — re-draft against a crib with that block or drop the param, then mey_pack_check`);
    }
    const cribHeader = `/* crib: ${a.crib} — structure + voices cloned, tokens substituted per mode (${Object.keys(subs).join(", ") || "none"}) */`;
    const full = (inspireHeader ? inspireHeader + "\n" : "") + cribHeader + "\n" + css;
    return {
      id,
      identity,
      modes: paletteTarget !== cribCanonical && a.modes?.length ? modes : cribPack.modes,
      canonicalMode: effectiveCanonical,
      contrast: cribContrast,
      crib: a.crib,
      ...(inspireUrls.length || inspireImages.length ? { inspire: { urls: inspireUrls, images: inspireImages } } : {}),
      css: full.endsWith("\n") ? full : full + "\n",
      ...(unsubstitutedCribVars.length ? { unsubstitutedCribVars } : {}),
      ...(cribWarnings.length ? { warnings: cribWarnings } : {}),
      note: "Crib clone: selectors renamed to the new pack, tokens substituted per mode block. Retune values pack_check flags, then mey_new_theme + gen + mey_pack_check.",
    };
  }
  const warnings = [];
  const contrast = {};
  for (const mode of modes) {
    const table = contrastTable(valuesFor(mode));
    contrast[mode] = table;
    for (const entry of table) {
      if (entry.pass === false) {
        warnings.push(`${mode} mode: ${entry.pair} is ${entry.ratio.toFixed(2)}:1 (WCAG AA needs 4.5:1)`);
      }
    }
  }
  const lbw = lightBgWarning(parts.join("\n"), canonical);
  if (lbw) warnings.push(lbw);
  return {
    id,
    identity,
    modes,
    canonicalMode: canonical,
    contrast,
    ...(inspireUrls.length || inspireImages.length ? { inspire: { urls: inspireUrls, images: inspireImages } } : {}),
    css: (inspireHeader ? inspireHeader + "\n" : "") + parts.join("\n\n") + "\n",
    ...(warnings.length ? { warnings } : {}),
    note: "Draft only. Review, then mey_new_theme to write it, add a manifest themes entry, and run pnpm gen.",
  };
}

function newTheme(a = {}) {
  const id = a.id;
  if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) return { error: "id must be kebab-case" };
  const dir = join(uiRoot, "src/themes", id);
  const file = join(dir, "theme.css");
  if (existsSync(file)) return { error: `theme ${id} already exists at src/themes/${id}/theme.css` };
  if (!a.css) return { error: "css is required (generate one with mey_theme_draft first)" };
  if (!a.css.includes(`[data-mey-theme="${id}"]`)) {
    return { error: `css must declare a [data-mey-theme="${id}"] block` };
  }
  const declaredTokens = [...new Set([...a.css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((mm) => mm[1]))];
  const isPrivateToken = (n) => n.startsWith(`--${id}-`) || n.startsWith(`--mey-${id}-`);
  const privateTokens = declaredTokens.filter(isPrivateToken);
  const badTokens = declaredTokens.filter(
    (n) => !isPrivateToken(n) && !isL2Token(n) && !DECLARED_SLOTS.has(n),
  );
  if (badTokens.length) return { error: `css declares unknown tokens: ${badTokens.join(", ")} (schema: src/tokens.ts)` };
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, a.css);
  const written = [`src/themes/${id}/theme.css`];
  const label = a.label ?? id.charAt(0).toUpperCase() + id.slice(1);
  const modes = (a.modes?.length ? a.modes : ["light"]).map((mm) => `"${mm}"`).join(", ");
  try {
    const manifestPath = join(uiRoot, "mey.manifest.mjs");
    const manifest = readFileSync(manifestPath, "utf8");
    if (!manifest.includes(`"${id}": { label:`) && !new RegExp(`^  ${id}: \\{`, "m").test(manifest)) {
      const themesAt = manifest.indexOf("export const themes = {");
      const closeAt = manifest.indexOf("\n};", themesAt);
      if (themesAt < 0 || closeAt < 0) throw new Error("could not locate the themes object in mey.manifest.mjs");
      const entry = `  ${id}: { label: "${label}", identity: "${a.identity ?? "none"}", modes: [${modes}], extends: "base", css: "src/themes/${id}/theme.css", status: "experimental" },\n`;
      writeFileSync(manifestPath, manifest.slice(0, closeAt + 1) + entry + manifest.slice(closeAt + 1));
      written.push("mey.manifest.mjs (themes entry)");
    }
  } catch (err) {
    return { written, registrationError: `manifest: ${err.message}`, next: [`add a "${id}" entry to the themes object in mey.manifest.mjs by hand`] };
  }
  try {
    const pkgPath = join(uiRoot, "package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    pkg.exports[`./themes/${id}`] = `./src/themes/${id}/theme.css`;
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
    written.push("package.json (./themes/" + id + " export)");
  } catch (err) {
    return { written, registrationError: `package.json: ${err.message}`, next: [`add "./themes/${id}" to ui package.json exports by hand`] };
  }
  return {
    written,
    ...(privateTokens.length ? { warnings: [`pack-private tokens allowed (namespaced, not portable): ${privateTokens.join(", ")}`] } : {}),
    next: [
      "run: pnpm --filter @meymatrix/ui gen",
      "import it in the app: @import \"@meymatrix/ui/themes/" + id + "\" and bind theme=\"" + id + "\" on MeyShell",
    ],
  };
}

/** PascalCase → kebab-case ("ScratchProbe" → "scratch-probe",
 * acronyms keep one dash: "QRCode" → "qr-code"). Applied to the name
 * WITHOUT the Mey prefix — every scaffolded filename/attr re-adds it
 * (`mey-<kebab>.css`, `data-mey-<kebab>`). */
function kebab(pascal) {
  return pascal
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}

function newComponent(a = {}) {
  const raw = (a.name ?? "").replace(/^Mey/, "");
  if (!/^[A-Z][A-Za-z0-9]*$/.test(raw)) return { error: "name must be PascalCase (with or without the Mey prefix)" };
  const name = `Mey${raw}`;
  const file = join(uiRoot, "src/components", `${name}.tsx`);
  if (existsSync(file)) return { error: `${name} already exists` };
  if (entries[name]) return { error: `${name} is already in the manifest` };
  const category = a.category ?? "pattern";
  const kebabName = kebab(raw);
  const tsx = `import type { HTMLAttributes, ReactNode } from "react";
import "./mey-${kebabName}.css";

export interface ${name}Props extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** ${name} — scaffolded by the MeyMatrix MCP. Server-safe by default (add
 * "use client" only when a hook or browser API arrives). The look lives in
 * mey-${kebabName}.css slots re-derived from L2; identity is the ambient
 * theme (a data-mey-theme ancestor), never an element prop. */
export function ${name}({ className, style, children, ...rest }: ${name}Props) {
  return (
    <div className={className} style={style} data-mey-${kebabName} {...rest}>
      {children}
    </div>
  );
}
`;
  const css = `@layer theme, base, components, utilities;

/* ${name} — slot contract (re-derived from L2 in @layer components):
 *   --mey-${kebabName}-bg
 *   --mey-${kebabName}-ink
 */
@layer components {
  :where([data-mey-${kebabName}]) {
    --mey-${kebabName}-bg: var(--mey-surface, #141414);
    --mey-${kebabName}-ink: var(--mey-text, #fafafa);
    background: var(--mey-${kebabName}-bg);
    color: var(--mey-${kebabName}-ink);
  }
}
`;
  writeFileSync(file, tsx);
  writeFileSync(join(uiRoot, "src/components", `mey-${kebabName}.css`), css);

  const manifestPath = join(uiRoot, "mey.manifest.mjs");
  const manifest = readFileSync(manifestPath, "utf8");
  const at = manifest.indexOf("export const entries = {");
  const insertAt = manifest.indexOf("\n", at) + 1;
  const updated =
    manifest.slice(0, insertAt) +
    `  ${name}: { category: "${category}", css: "components/mey-${kebabName}.css" },\n` +
    manifest.slice(insertAt);
  writeFileSync(manifestPath, updated);

  // Barrel exports (forgotten barrels = component importable from nowhere).
  const componentsIndex = join(uiRoot, "src/components/index.ts");
  const ci = readFileSync(componentsIndex, "utf8");
  if (!ci.includes(`./${name}`)) {
    const cardLine = ci.match(/^export \{ MeyCard.*$/m)?.[0];
    if (cardLine) {
      writeFileSync(componentsIndex, ci.replace(cardLine, cardLine + `\nexport { ${name}, type ${name}Props } from "./${name}";`));
    }
  }
  const rootIndexPath = join(uiRoot, "src/index.ts");
  const ri = readFileSync(rootIndexPath, "utf8");
  if (!ri.includes(`from "./components/${name}"`) && !ri.includes(`{ ${name},`)) {
    const anchor = 'export { MeyCard, type MeyCardProps } from "./components";';
    if (ri.includes(anchor)) {
      writeFileSync(rootIndexPath, ri.replace(anchor, anchor + `\nexport { ${name}, type ${name}Props } from "./components/${name}";`));
    }
  }

  let gen = "skipped";
  try {
    execFileSync("node", [join(here, "gen.mjs")], { cwd: uiRoot, stdio: "pipe" });
    gen = "ok — ran node scripts/gen.mjs itself (keys.gen.ts, docs/KIT.md, props.gen.json, packs.gen.ts are fresh)";
  } catch {
    gen = "failed — run pnpm --filter @meymatrix/ui gen before anything else";
  }
  return {
    written: [`src/components/${name}.tsx`, `src/components/mey-${kebabName}.css`],
    manifest: "entry added",
    barrel: "src/components/index.ts + src/index.ts exports added where anchors matched — confirm both landed (a missed barrel = importable from nowhere)",
    gen,
    // Exact order, because the stale loop is always the same: manifest or
    // Props edited → tests/typecheck run against stale props.gen.json →
    // mysterious failures → gen → green. Gen already ran above; only
    // re-run it when the manifest/Props change again, and always BEFORE
    // gen:check/typecheck/test.
    next: [
      "1. fill props/slots in the scaffolded tsx/css",
      "2. mey_validate <new-file> (file-scoped: global theme/gen noise lands in globalIssues, never fails this check)",
      "3. pnpm --filter @meymatrix/ui gen:check",
      "4. pnpm --filter @meymatrix/ui typecheck",
      "5. pnpm --filter @meymatrix/ui test (add a render/behavior test in test/ first)",
      "if you edit mey.manifest.mjs or any *Props interface after scaffolding: re-run `pnpm --filter @meymatrix/ui gen` FIRST, then steps 2-5 — never test against stale generated artifacts",
    ],
  };
}

/* ---------- MCP plumbing ---------- */

function loadedFontFamilies() {
  const loaded = new Set();
  try {
    const fontCss = readFileSync(join(citadelRoot, "meymatrix/font/css.css"), "utf8");
    const famName = { "chakra-petch": "Chakra Petch", "oswald": "Oswald", "space-grotesk": "Space Grotesk", "rajdhani": "Rajdhani", "permanent-marker": "Permanent Marker", "noto-sans-egyptian-hieroglyphs": "Noto Sans Egyptian Hieroglyphs", "inter": "Inter", "jetbrains-mono": "JetBrains Mono", "unbounded": "Unbounded", "ibm-plex-mono": "IBM Plex Mono" };
    for (const m of fontCss.matchAll(/@fontsource\/([a-z0-9-]+)/g)) loaded.add(famName[m[1]] ?? m[1]);
    for (const m of fontCss.matchAll(/font-family:\s*"([^"]+)"/g)) loaded.add(m[1]);
  } catch { /* font package unreadable */ }
  return loaded;
}

const VOICE_SURFACES = [
  ["button", ["[data-mey-button]"]],
  ["card", ["[data-mey-card]"]],
  ["dialog", ["[data-mey-dialog]"]],
  ["controls", ["--mey-control-", ".mey-input"]],
  ["tabs", ["--mey-tabs", ".mey-tabs"]],
  ["table", ["--mey-table", ".mey-table"]],
  ["console", [".mey-console"]],
  ["chat", [".mey-chat"]],
  ["nav", ["[data-mey-nav]", ".mey-nav"]],
  ["pane", ["[data-mey-pane]", ".mey-pane__bar"]],
  ["source", [".mey-source-view", "--mey-source-"]],
  ["tree", [".mey-tree-view"]],
  ["activitybar", [".mey-activitybar"]],
  ["statusbar", [".mey-statusbar"]],
  ["editortabs", [".mey-editortabs"]],
  ["tablet", ["[data-mey-tablet]", ".meycult-tablet"]],
  ["glyph", ["[data-mey-glyph-card]", ".meycult-glyph-card", ".mey-glyph-card"]],
  ["terminal", [".mey-terminal"]],
  ["inspector", [".mey-inspector"]],
  ["calendar", [".mey-calendar", "[data-mey-calendar]"]],
  ["composer", [".mey-chat-composer", ".mey-composer__plate", ".mey-composer"]],
];

/** Surfaces whose kit CSS is deliberately unlayered (controls.css NOTE):
 * direct-property pack rules against these silently lose to the sheet —
 * voice them with slots or inline cssVars instead. */
const UNLAYERED_SURFACE_CLASSES = [".mey-input", ".mey-textarea", ".mey-select__control", ".mey-select", ".mey-switch", ".mey-label", ".mey-tag"];

/** Brace-matched @layer block ranges [start, end) — a pack rule inside
 * one loses to the unlayered controls.css regardless of specificity. */
function layerRanges(cssText) {
  const ranges = [];
  let at = 0;
  while (true) {
    const i = cssText.indexOf("@layer", at);
    if (i < 0) break;
    at = i + 6;
    const open = cssText.indexOf("{", i);
    if (open < 0) continue;
    // `@layer a, b;` (order declaration) has no block — the next "{"
    // belongs to a later rule; only treat as a block when no ";" intervenes.
    if (cssText.slice(i, open).includes(";")) continue;
    let depth = 0;
    let end = -1;
    for (let j = open; j < cssText.length; j++) {
      if (cssText[j] === "{") depth++;
      else if (cssText[j] === "}" && --depth === 0) { end = j + 1; break; }
    }
    if (end > 0) ranges.push([i, end]);
  }
  return ranges;
}

/** Rough (a,b,c) specificity of one selector: ids / classes+attrs+pseudo-
 * classes / elements+pseudo-elements. :where() contents count 0. */
function selectorSpecificity(sel) {
  const noWhere = sel.replace(/:where\([^)]*\)/g, "");
  const a = (noWhere.match(/#[a-zA-Z0-9_-]+/g) ?? []).length;
  const b =
    (noWhere.match(/\.[a-zA-Z0-9_-]+/g) ?? []).length +
    (noWhere.match(/\[[^\]]*\]/g) ?? []).length +
    (noWhere.match(/:(?!:)[a-z-]+(\([^)]*\))?/g) ?? []).length;
  const c = (noWhere.match(/(^|[\s>+~])([a-zA-Z][a-zA-Z0-9]*|::[a-z-]+)/g) ?? []).length;
  return [a, b, c];
}

function specLess(x, y) {
  for (let k = 0; k < 3; k++) {
    if (x[k] !== y[k]) return x[k] < y[k];
  }
  return false;
}

function unlayeredOverrideWarnings(cssText) {
  const warnings = [];
  const ranges = layerRanges(cssText);
  const inLayer = (pos) => ranges.some(([s, e]) => pos >= s && pos < e);
  for (const cls of UNLAYERED_SURFACE_CLASSES) {
    let at = 0;
    while (true) {
      const i = cssText.indexOf(cls, at);
      if (i < 0) break;
      at = i + cls.length;
      const open = cssText.indexOf("{", i);
      if (open < 0) continue;
      const close = cssText.indexOf("}", open);
      if (close < 0) continue;
      // Selector text for this rule: back to the previous "}" (or a
      // enclosing block's "{"), then keep the comma-part holding cls.
      let selStart = cssText.lastIndexOf("}", i);
      const braceBefore = cssText.lastIndexOf("{", i);
      if (braceBefore > selStart) selStart = braceBefore;
      const selectorText = cssText.slice(selStart + 1, open);
      const part = selectorText.split(",").find((p) => p.includes(cls)) ?? selectorText;
      // Round 18 cascade model: pack CSS is imported after controls.css,
      // so an UNLAYERED rule at equal-or-higher specificity than the base
      // class rule (0,1,0) wins — no warning. Warn only when the
      // declaration actually loses: the rule sits inside @layer (layered
      // sheets lose to unlayered at any specificity), or its selector
      // is strictly less specific than the base rule.
      const loses = inLayer(selStart) || specLess(selectorSpecificity(part), [0, 1, 0]);
      if (!loses) continue;
      const body = cssText.slice(open + 1, close);
      for (const decl of body.split(";")) {
        const m = decl.match(/^\s*([a-z-]+)\s*:([^;]*)/);
        if (m && !m[1].startsWith("--") && !m[2].includes("!important")) {
          warnings.push(`direct "${m[1]}" on ${cls} loses to unlayered controls.css — use a slot var or cssVars`);
        }
      }
    }
  }
  return [...new Set(warnings)];
}

/**
 * Scored pack report for the iterative theme loop: token completeness per
 * mode, WCAG contrast pairs, which component surfaces the pack voices
 * (vs silently inherits), font loading, and registration state.
 */
function packCheck(id) {
  const t = themes[id];
  if (!t) return { error: `unknown theme ${id}`, known: Object.keys(themes).sort() };
  const cssPath = join(uiRoot, t.css);
  const cssText = existsSync(cssPath) ? readFileSync(cssPath, "utf8") : "";
  const { root: base, lightSrc } = baseVarsSplit();
  const { canonical, dark, light, scheme } = themeBlocks(id, cssPath);
  const resolvedFor = (mode) => {
    let out = mode === "light" ? { ...base, ...lightSrc, ...canonical } : { ...base, ...canonical };
    if (mode === "dark" && Object.keys(dark).length) out = { ...out, ...dark };
    if (mode === "light" && Object.keys(light).length) out = { ...out, ...light };
    return out;
  };
  const completeness = {};
  const contrast = {};
  for (const mode of t.modes) {
    const vars = resolvedFor(mode);
    completeness[mode] = requiredTokens.filter((tok) => !(tok in vars));
    const fails = [];
    for (const [fgTok, bgTok] of CONTRAST_PAIRS) {
      const ratio = contrastRatio(vars[fgTok], vars[bgTok]);
      if (ratio !== null && ratio < 4.5) fails.push(`${fgTok} on ${bgTok} = ${ratio.toFixed(2)}:1`);
    }
    contrast[mode] = fails;
  }
  const voice = Object.fromEntries(
    VOICE_SURFACES.map(([surface, markers]) => [surface, markers.some((m) => cssText.includes(m)) ? "voiced" : "default"]),
  );
  const packFamilies = new Set();
  for (const m of cssText.matchAll(/--mey-font-[a-z]+:\s*([^;]+);/g)) {
    for (const q of m[1].matchAll(/"([^"]+)"/g)) packFamilies.add(q[1]);
  }
  const loaded = loadedFontFamilies();
  const missingFonts = [...packFamilies].filter((f) => !loaded.has(f));
  let pkgExport = false;
  try {
    const pkg = JSON.parse(readFileSync(join(uiRoot, "package.json"), "utf8"));
    pkgExport = Boolean(pkg.exports?.[`./themes/${id}`]);
  } catch { /* unreadable package.json surfaces in validate */ }
  const modesMissingBlocks = t.modes.filter((m) => {
    if (m === scheme.canonical) return false;
    return m === "dark" ? !Object.keys(dark).length : !Object.keys(light).length;
  });
  /* Registry parity gates: manifest pack modes vs the builtin element
   * theme vs any component-module registration must agree, or the pack
   * silently clamps to the element's modes at runtime (the MeyGateway way
   * bug: pack dual-mode, registered element dark-only). Pack-wins runtime
   * (explicit theme=) covers a modes mismatch ONLY when the generated
   * legacy bag has a token block for every pack mode — uncovered modes
   * warn harder. Dual-mode elements also need nav.backgroundLight or the
   * bar keeps its dark ground in light mode. */
  const parityWarnings = [];
  const identity = t.identity;
  const sameModes = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
  const builtinModes = identity && identity !== "any" && identity !== "none" ? (BUILTIN_MODES[identity] ?? null) : null;
  const registeredModes = identity && REGISTERED_MODES[identity] ? REGISTERED_MODES[identity] : builtinModes;
  const navBackgroundLight = identity
    ? (BUILTIN_NAV_LIGHT[identity] ?? (ELEMENT_ACCENTS[identity] ? false : null))
    : null;
  if (identity && identity !== "any" && identity !== "none") {
    if (!builtinModes) {
      parityWarnings.push(`parity: no builtin element theme for identity "${identity}" — pack modes [${t.modes.join(", ")}] cannot paint through the element registry (add a builtin entry mirroring the pack)`);
      if (t.modes.length > 1) {
        parityWarnings.push(`parity: dual-mode ${identity} resolves through the generic fallback, which has no nav.backgroundLight — the nav bar keeps its dark ground in light mode`);
      }
    } else {
      if (!sameModes(builtinModes, t.modes)) {
        if (modesMissingBlocks.length) {
          parityWarnings.push(`parity: pack modes [${t.modes.join(", ")}] differ from builtin ${identity} modes [${builtinModes.join(", ")}] AND the pack has no token block for [${modesMissingBlocks.join(", ")}] — those modes will not paint`);
        } else {
          parityWarnings.push(`parity: pack modes [${t.modes.join(", ")}] differ from builtin ${identity} modes [${builtinModes.join(", ")}] — covered by pack-wins runtime + generated bags only; keep bag coverage for every pack mode`);
        }
      }
      if (registeredModes && !sameModes(registeredModes, builtinModes)) {
        parityWarnings.push(`parity: registered ${identity} modes [${registeredModes.join(", ")}] differ from builtin modes [${builtinModes.join(", ")}] (double-registration drift — single-source the registration in builtin.ts)`);
      }
      if ((builtinModes.length > 1 || t.modes.length > 1) && navBackgroundLight === false) {
        parityWarnings.push(`parity: dual-mode ${identity} has no nav.backgroundLight — the nav bar keeps its dark ground in light mode`);
      }
    }
  }
  const parity = {
    manifestModes: t.modes,
    builtinModes,
    registeredModes,
    navBackgroundLight,
    bagCoveredModes: t.modes.filter((mm) => !modesMissingBlocks.includes(mm)),
  };
  /* Declared-token gate: pack CSS may only declare L2 schema tokens,
   * component slot vars, or its own namespaced private vars (allowed,
   * not portable — same carve-out as validate/mey_new_theme). */
  const unknownTokens = Object.keys(themeCssVars(cssPath)).filter(
    (name) =>
      !name.startsWith(`--${id}-`) &&
      !name.startsWith(`--mey-${id}-`) &&
      !isL2Token(name) &&
      !SLOT_ALLOWLIST.has(name) &&
      !SLOT_CONSUMED.has(name) &&
      (THEME_VAR_PACKS[name] ?? 0) < 2,
  );
  for (const name of unknownTokens) {
    parityWarnings.push(`theme ${id} declares non-schema token ${name} (outside the L2 + component-slots allowlist)`);
  }
  const overrideWarnings = [...parityWarnings, ...unlayeredOverrideWarnings(cssText)];
  if (voice.chat === "voiced" && !/mey-permission-card|mey-composer|mey-chat-composer/.test(cssText)) {
    overrideWarnings.push("chat is voiced but no permission/composer surface is — transcript cards will inherit the base chat voice (often the avatar comic plate); voice .mey-permission-card / .mey-chat-composer for a coherent chat family");
  }
  const inspireRefs = [...cssText.matchAll(/\/\* inspire(-ref)?: ([^*]+) \*\//g)].map((m) => m[2].trim());
  for (const ref of inspireRefs) {
    if (/^https?:\/\//.test(ref)) continue;
    if (!existsSync(join(citadelRoot, ref))) overrideWarnings.push(`inspire ref not found: ${ref} (drop the PNG under meymatrix/dev/public/inspire/${id}/ or fix the header)`);
  }
  /* ok = completeness + contrast only; override warnings are reported
   * separately via warningCount/warnings and deliberately do NOT flip
   * ok (round 16 decision): making ok require warningCount === 0 was
   * tried and reverted on measurement — after the round-16 label-slot
   * conversions, furnace (7), terminal (6) and pow (1) still carry
   * override warnings while passing completeness+contrast, so the
   * stricter rule would have flipped three previously-ok packs to red
   * for warnings outside that fix's scope. Agents must read
   * warningCount alongside ok; struggle itself is at 0. */
  const ok =
    Object.values(completeness).every((l) => l.length === 0) &&
    Object.values(contrast).every((l) => l.length === 0);
  return {
    id,
    ok,
    modes: t.modes,
    completeness,
    contrast,
    ...(modesMissingBlocks.length ? { modesMissingBlocks } : {}),
    voice,
    fonts: { loaded: [...packFamilies].filter((f) => loaded.has(f)), missing: missingFonts },
    ...(inspireRefs.length ? { inspire: inspireRefs } : {}),
    warningCount: overrideWarnings.length,
    clean: ok && overrideWarnings.length === 0,
    ...(overrideWarnings.length ? { warnings: overrideWarnings } : {}),
    parity,
    ...(unknownTokens.length ? { unknownTokens } : {}),
    registration: { manifest: true, cssFile: existsSync(cssPath), packageExport: pkgExport },
  };
}


function readSlice(path, from, to) {
  try {
    const lines = readFileSync(path, "utf8").split("\n");
    return lines.slice(from, to).join("\n");
  } catch {
    return "(unreadable)";
  }
}

/** One-call orientation bundles so a fresh agent stops cat-dumping the repo. */
function kitContext(a = {}) {
  const task = a.task ?? "element";
  if (task === "element") {
    const builtin = readSlice(join(uiRoot, "src/brand/builtin.ts"), 0, 400);
    const deltaAt = builtin.indexOf("  delta: {");
    return {
      task,
      checklist: readSlice(join(uiRoot, "docs/ELEMENT-CREATION.md"), 0, 60),
      neighborEmblem: readSlice(join(uiRoot, "src/emblems/delta.ts"), 0, 12),
      builtinNeighborExcerpt: deltaAt >= 0 ? builtin.slice(deltaAt, deltaAt + 700) : "(delta entry not found — search builtin.ts for generic() entries)",
      note: "Canonical recent example: delta (git show f0717d2). Copy its shape across the six registration points, then run gen + typecheck; compiler errors guide the rest.",
    };
  }
  if (task === "theme") {
    const crib = a.crib && themes[a.crib] ? a.crib : "geist";
    return {
      task,
      crib,
      requiredTokens,
      cribCss: (() => {
        const full = readFileSync(join(uiRoot, themes[crib].css), "utf8");
        const lines = full.split("\n").length;
        return lines <= 700 ? full : readSlice(join(uiRoot, themes[crib].css), 0, 400) + "\n/* …truncated: read the full pack for its voice rules… */";
      })(),
      packCheck: `mey_pack_check ${crib} shows the target shape (completeness, contrast, voice coverage)`,
      note: "Draft with mey_theme_draft { crib } to clone structure+voices, then mey_new_theme, gen, builtin bag wiring (delta pattern in builtin.ts), and screenshot both modes on /showcase/theme-check?theme=<id>&mode=<mode>. Voice controls via slot vars only (--mey-control-radius, --font-label, --mey-tag-radius, --mey-switch-radius): direct border-radius/font-family on .mey-input/.mey-label/.mey-tag loses to the unlayered controls.css (pack_check warns). If your nav bar keeps one ground in both modes, explicitly voice the wordmark ink on it — the mode-flipped default ink can vanish (round 12 chart defect).",
    };
  }
  if (task === "app") {
    return {
      task,
      starter: starter(),
      axialNavPattern: readSlice(join(citadelRoot, "meyavatar/src/components/AvatarNav.tsx"), 0, 90),
      note: "Scaffold with scripts/new-app.mjs <slug> --theme <pack> from citadel root, pnpm install, then replace the template shell. Theme-check: /showcase/theme-check?theme=<pack>&mode=<mode>.",
    };
  }
  if (task === "component") {
    return {
      task,
      siblingExample: readSlice(join(uiRoot, "src/components/MeyPageHeader.tsx"), 0, 60),
      siblingCss: readSlice(join(uiRoot, "src/components/mey-page-header.css"), 0, 40),
      note: "Scaffold with mey_new_component, fill slots from L2, register in manifest, gen, add a render test (pattern: test/round4-kit.test.tsx) and a theme-check fixture. Callback-taking components must be client components.",
    };
  }
  return { error: `unknown task "${task}" (known: element, theme, app, component)` };
}

function kitMap() {
  const byCategory = {};
  for (const [name, e] of Object.entries(entries)) {
    (byCategory[e.category] ??= []).push(name);
  }
  let icons = [];
  try {
    const iconSrc = readFileSync(join(uiRoot, "src/icons/MeyIcon.tsx"), "utf8");
    const m = iconSrc.match(/export type MeyIconName =([\s\S]*?);/);
    icons = m ? [...m[1].matchAll(/"([a-zA-Z]+)"/g)].map((x) => x[1]) : [];
  } catch { /* icons unreadable */ }
  return {
    componentsByCategory: Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, v.sort()])),
    themes: Object.entries(themes).map(([id, t]) => ({ id, identity: t.identity, modes: t.modes })),
    elements: Object.entries(ELEMENT_ACCENTS).map(([id, accent]) => ({ id, accent })),
    icons,
    tools: TOOLS.map((t) => t.name),
  };
}

/** Shared harvester: palette/type hints from a page's HTML (+ fetched CSS). */
function harvestHints(html) {
  const themeColor = html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i)?.[1] ?? null;
  const hexes = [...html.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase());
  const counts = {};
  for (const h of hexes) counts[h] = (counts[h] ?? 0) + 1;
  const topColors = Object.entries(counts).sort((x, y) => y[1] - x[1]).slice(0, 10).map(([value, n]) => ({ value, occurrences: n }));
  const fonts = [...new Set([...html.matchAll(/font-family:\s*([^;]{1,80})/gi)].map((m) => m[1].trim()))].slice(0, 6);
  const cssVars = {};
  const varCounts = {};
  for (const m of html.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]{1,80});/gi)) {
    if (!(m[1] in cssVars)) cssVars[m[1]] = m[2].trim();
  }
  for (const m of html.matchAll(/--[a-z0-9-]+/gi)) varCounts[m[0]] = (varCounts[m[0]] ?? 0) + 1;
  const rankedVars = Object.fromEntries(
    Object.entries(cssVars).sort((x, y) => (varCounts[y[0]] ?? 0) - (varCounts[x[0]] ?? 0)).slice(0, 80),
  );
  return { themeColor, topColors, fonts, cssVars: rankedVars };
}

async function fetchText(url, ms = 8000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms), redirect: "follow" });
  return { status: res.status, text: (await res.text()).slice(0, 600_000) };
}

/** Fetch reference sites and harvest machine-readable palette/type hints. */
async function inspire(a = {}) {
  const urls = [...(a.urls ?? [])].map(String).filter(Boolean).slice(0, 5);
  if (!urls.length) return { error: "urls required (1-5 reference sites)" };
  const results = [];
  for (const url of urls) {
    try {
      const { status, text: html } = await fetchText(url);
      const hints = harvestHints(html);
      results.push({ url, status, themeColor: hints.themeColor, topColors: hints.topColors, fonts: hints.fonts, cssVars: Object.entries(hints.cssVars).slice(0, 24).map(([k, v]) => `${k}: ${v}`) });
    } catch (err) {
      results.push({ url, error: String(err?.message ?? err) });
    }
  }
  return {
    results,
    note: "Hints only — eyeball the real thing via screenshots (drop PNGs in meymatrix/dev/public/inspire/<pack>/) and draft tokens from evidence, then mey_theme_draft { inspire: { urls } }. For direct token extraction use mey_theme_import.",
  };
}

const IMPORT_NAME_MAP = [
  [/^--mey-/i, (name) => name.toLowerCase()],
  [/bg|background|canvas/i, () => "--mey-bg"],
  [/surface|card|panel|raised/i, () => "--mey-surface"],
  [/muted|sunken|recessed|subtle/i, () => "--mey-surface-muted"],
  [/overlay|popover|menu|dropdown|modal/i, () => "--mey-overlay"],
  [/border|line|divider|outline|stroke/i, () => "--mey-line"],
  [/text|foreground|ink|color-text/i, () => "--mey-text"],
  [/accent|primary|brand|link|cta/i, () => "--mey-accent"],
  [/danger|error/i, () => "--mey-danger"],
  [/success/i, () => "--mey-success"],
  [/warning/i, () => "--mey-warning"],
  [/info/i, () => "--mey-info"],
  [/ring|focus/i, () => "--mey-ring"],
];

/**
 * Import candidate tokens straight from a live site's stylesheets:
 * fetch the page + up to 3 linked CSS files, harvest custom properties,
 * and map them onto L2 names (exact --mey-* wins, then name heuristics).
 */
async function themeImport(a = {}) {
  const url = String(a.url ?? "");
  if (!/^https?:\/\//.test(url)) return { error: "url required (http(s)://…)" };
  let page;
  try {
    page = await fetchText(url);
  } catch (err) {
    return { error: `fetch failed: ${String(err?.message ?? err)}` };
  }
  const cssTexts = [page.text];
  const hrefs = [...page.text.matchAll(/<link[^>]+href=["']([^"']+\.css[^"']*)["']/gi)].map((m) => m[1]).slice(0, 3);
  for (const href of hrefs) {
    try {
      const abs = new URL(href, url).href;
      cssTexts.push((await fetchText(abs)).text);
    } catch { /* one bad stylesheet never sinks the import */ }
  }
  const merged = harvestHints(cssTexts.join("\n"));
  const candidates = {};
  const unmapped = [];
  for (const [name, value] of Object.entries(merged.cssVars)) {
    const hit = IMPORT_NAME_MAP.find(([re]) => re.test(name));
    if (!hit) { if (unmapped.length < 16) unmapped.push(name); continue; }
    const token = hit[1](name);
    if (!(token in candidates)) candidates[token] = { value, from: name, confidence: token === name.toLowerCase() ? "exact" : "heuristic" };
  }
  const draftParams = {};
  const DRAFT_KEY = { "--mey-bg": "bg", "--mey-surface": "surface", "--mey-surface-muted": "surfaceMuted", "--mey-line": "line", "--mey-line-strong": "lineStrong", "--mey-text": "text", "--mey-text-muted": "textMuted", "--mey-accent": "accent", "--mey-accent-ink": "accentInk", "--mey-danger": "danger", "--mey-success": "success", "--mey-warning": "warning", "--mey-info": "info" };
  for (const [tok, c] of Object.entries(candidates)) if (DRAFT_KEY[tok]) draftParams[DRAFT_KEY[tok]] = c.value;
  const fontHint = {};
  for (const stack of merged.fonts) {
    if (/mono|code/i.test(stack) && !fontHint.fontMono) fontHint.fontMono = stack;
    else if (/display|black|heading/i.test(stack) && !fontHint.fontHeading) fontHint.fontHeading = stack;
    else if (!fontHint.fontBody) fontHint.fontBody = stack;
  }
  return {
    url,
    status: page.status,
    candidates,
    draftParams,
    fonts: { stacks: merged.fonts, ...fontHint },
    topColors: merged.topColors,
    unmappedVars: unmapped,
    note: "Candidate tokens only — confirm by eye on theme-check (both modes) before wiring. Feed draftParams into mey_theme_draft (add id/identity/modes), or hand-pick from candidates.",
  };
}

const TOOLS = [
  { name: "mey_components", description: "List kit components (optionally by category) with import paths, slots and status.", inputSchema: { type: "object", properties: { category: { type: "string" } } }, run: (a) => componentList(a) },
  { name: "mey_component", description: "One component's contract: extracted props (name/type/optional/JSDoc from src/brand/props.gen.json) plus the full Props interface source (propsInterface, capped at 12000 chars), token slots, import path (root barrel preferred), usage snippet.", inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] }, run: (a) => componentDetail(a.name) },
  { name: "mey_themes", description: "List theme packs with identity, modes and extends.", inputSchema: { type: "object", properties: {} }, run: () => themeList() },
  { name: "mey_theme", description: "One theme pack resolved: metadata plus every declared token value.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] }, run: (a) => themeDetail(a.id) },
  { name: "mey_pack_check", description: "Scored theme-pack report for the iterative theme loop: per-mode token completeness, WCAG contrast pairs, voice coverage per component surface, font loading, and registration state. Use after creating/editing a pack, before wiring an app.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] }, run: (a) => packCheck(a.id) },
  { name: "mey_context", description: "Orientation bundle for a task shape (element | theme | app | component): checklist + neighbour sources + registration points in one call. Use FIRST on a fresh task instead of cat-dumping repo files.", inputSchema: { type: "object", properties: { task: { type: "string" }, crib: { type: "string" } }, required: ["task"] }, run: (a) => kitContext(a) },
  { name: "mey_kit_map", description: "Whole-kit map in one call: components by category, themes, elements+accents, icon names, tool names. Use when orienting fresh or unsure what exists.", inputSchema: { type: "object", properties: {} }, run: () => kitMap() },
  { name: "mey_inspire", description: "Fetch 1-5 reference sites and harvest palette/type hints (theme-color, frequent hexes, CSS vars, font stacks) for a theme draft. Pair with PNG screenshots in public/inspire/<pack>/.", inputSchema: { type: "object", properties: { urls: { type: "array", items: { type: "string" } } }, required: ["urls"] }, run: (a) => inspire(a) },
  { name: "mey_theme_import", description: "Extract candidate L2 tokens from a live site stylesheets (custom properties + palette/font harvesting, name-mapped to --mey-* with draft params). Use when a user points at a site whose tokens should seed a new pack.", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] }, run: (a) => themeImport(a) },
  { name: "mey_tokens", description: "The canonical L2 token schema (names, descriptions, wildcards, required set).", inputSchema: { type: "object", properties: {} }, run: () => ({ tokens: tokenSpecs, wildcards: wildcardSpecs, required: requiredTokens }) },
  { name: "mey_usage", description: "A paste-ready usage snippet for a component, optionally inside a MeyTheme scope.", inputSchema: { type: "object", properties: { name: { type: "string" }, theme: { type: "string" } }, required: ["name"] }, run: (a) => componentDetail(a.name, a.theme ?? "porcelain") },
  { name: "mey_starter", description: "The canonical new-app starter set: globals.css contract, transpilePackages config, shell wrapper.", inputSchema: { type: "object", properties: {} }, run: () => starter() },
  { name: "mey_validate", description: "Contract checks: manifest/gen freshness, base completeness, theme token allowlist; optionally lint one file. With `file`, the check is file-scoped: ok/issues cover only that file, whole-kit findings ride along as globalIssues/globalWarnings and never fail the per-file result. Without `file`, whole-kit verdict.", inputSchema: { type: "object", properties: { file: { type: "string" } } }, run: (a) => validate(a?.file) },
  { name: "mey_theme_draft", description: "Generate a complete draft theme.css from design choices. Required tokens always filled; unknown tokens impossible.", inputSchema: { type: "object", properties: { id: { type: "string" }, identity: { type: "string" }, modes: { type: "array", items: { type: "string" } }, accent: { type: "string" }, accent2: { type: "string" }, accentInk: { type: "string" }, identityAccent: { type: "string" }, bg: { type: "string" }, surface: { type: "string" }, surfaceMuted: { type: "string" }, line: { type: "string" }, lineStrong: { type: "string" }, shadow: { type: "string" }, text: { type: "string" }, textMuted: { type: "string" }, highlight: { type: "string" }, highlightInk: { type: "string" }, danger: { type: "string" }, radiusMd: { type: "string" }, lightBg: { type: "string" }, lightSurface: { type: "string" }, lightText: { type: "string" }, lightTextMuted: { type: "string" }, lightAccent: { type: "string" }, lightAccentInk: { type: "string" }, darkBg: { type: "string" }, darkSurface: { type: "string" }, darkSurfaceMuted: { type: "string" }, darkLine: { type: "string" }, darkText: { type: "string" }, darkTextMuted: { type: "string" }, darkAccent: { type: "string" }, darkAccent2: { type: "string" }, darkAccentInk: { type: "string" }, darkHighlight: { type: "string" }, darkDanger: { type: "string" }, fontHeading: { type: "string" }, fontBody: { type: "string" }, fontLabel: { type: "string" }, fontLogo: { type: "string" }, fontHero: { type: "string" }, fontMono: { type: "string" }, crib: { type: "string", description: "Existing pack id to clone structure+voices from, substituting provided tokens." }, inspire: { type: "object", description: "Reference inspiration: existing-site URLs and/or PNG screenshot paths (e.g. public/inspire/<id>/shot.png). Carried into the draft CSS header.", properties: { urls: { type: "array", items: { type: "string" } }, images: { type: "array", items: { type: "string" } } } }, inspireUrls: { type: "array", items: { type: "string" } }, inspireImages: { type: "array", items: { type: "string" } } }, required: ["id"] }, run: (a) => themeDraft(a) },
  { name: "mey_new_theme", description: "WRITE: create src/themes/<id>/theme.css from approved draft CSS. Requires approval.", inputSchema: { type: "object", properties: { id: { type: "string" }, identity: { type: "string" }, modes: { type: "array", items: { type: "string" } }, css: { type: "string" } }, required: ["id", "css"] }, run: (a) => newTheme(a) },
  { name: "mey_new_component", description: "WRITE: scaffold a component (tsx + slot css + manifest entry + barrels + regenerate — gen runs inside the tool). Returns the exact next-step order (validate → gen:check → typecheck → test). Requires approval.", inputSchema: { type: "object", properties: { name: { type: "string" }, category: { type: "string" } }, required: ["name"] }, run: (a) => newComponent(a) },
];

const INSTRUCTIONS =
  "MeyMatrix kit registry. Consult mey_components/mey_component before writing new UI; never hand-copy a component. Prefer mey_new_component/mey_new_theme generators. Themes bind via theme= on MeyShell/MeyTheme; identity is theme metadata. Validate with mey_validate before finishing. The manifest (mey.manifest.mjs) is the source of truth — this server derives everything from it.";

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

async function handle(msg) {
  const { id, method, params } = msg;
  const reply = (result) => send({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });
  switch (method) {
    case "initialize":
      reply({
        protocolVersion: params?.protocolVersion ?? "2025-11-25",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "meymatrix", version: "0.1.0" },
        instructions: INSTRUCTIONS,
      });
      break;
    case "ping":
      reply({});
      break;
    case "tools/list":
      reply({ tools: TOOLS.map(({ run, ...t }) => t) });
      break;
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params?.name);
      if (!tool) return fail(-32602, `unknown tool ${params?.name}`);
      try {
        await loadKit(tool.name === "mey_validate");
        const data = await tool.run(params?.arguments ?? {});
        reply({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      } catch (err) {
        reply({ content: [{ type: "text", text: `error: ${err?.message ?? err}` }], isError: true });
      }
      break;
    }
    case "resources/list":
      reply({ resources: [] });
      break;
    case "prompts/list":
      reply({ prompts: [] });
      break;
    default:
      if (id !== undefined) fail(-32601, `method not found: ${method}`);
  }
}

const rl = createInterface({ input: process.stdin });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }
  void handle(msg);
});
process.stderr.write("meymatrix MCP server ready (stdio)\n");
