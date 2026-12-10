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
import { createInterface } from "node:readline";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const uiRoot = join(here, "..");
const citadelRoot = join(uiRoot, "..", "..");

const { entries, themes } = await import(join(uiRoot, "mey.manifest.mjs"));

/* ---------- data derivation ---------- */

const kebab = (s) =>
  s
    .replace(/^Mey/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();

// Token schema parsed from src/tokens.ts (the canonical L2 list).
const tokensSrc = readFileSync(join(uiRoot, "src/tokens.ts"), "utf8");
const tokenSpecs = [...tokensSrc.matchAll(/\{\s*name:\s*"([^"]+)",\s*description:\s*"([^"]+)"/g)].map(
  (m) => ({ name: m[1], description: m[2] }),
);
const wildcardSpecs = [...tokensSrc.matchAll(/\{\s*name:\s*"([^"]+\*)",[^}]*wildcard:\s*\[([^\]]+)\]/g)].map(
  (m) => ({ prefix: m[1].replace("*", ""), suffixes: [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]) }),
);
const requiredTokens = [
  ...tokensSrc
    .slice(tokensSrc.indexOf("MEY_REQUIRED_TOKENS"), tokensSrc.indexOf("];", tokensSrc.indexOf("MEY_REQUIRED_TOKENS")))
    .matchAll(/"(--mey-[a-z0-9-]+)"/g),
].map((m) => m[1]);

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
  const prefix = `--mey-${kebab(name)}-`;
  const found = [...readFileSync(cssPath, "utf8").matchAll(/(--mey-[a-z0-9-]+)\s*:/g)].map((m) => m[1]);
  return [...new Set(found.filter((n) => n.startsWith(prefix)))];
}

function importPathFor(entry) {
  return entry?.subpath ? `@meymatrix/ui/${entry.subpath}` : "@meymatrix/ui";
}

function genKeys() {
  const src = readFileSync(join(uiRoot, "src/brand/keys.gen.ts"), "utf8");
  const block = src.slice(src.indexOf("MEY_COMPONENT_KEYS"), src.indexOf("] as const"));
  return [...block.matchAll(/"(Mey[A-Za-z]+)"/g)].map((m) => m[1]);
}

/* ---------- tools ---------- */

const componentList = ({ category } = {}) =>
  Object.entries(entries)
    .filter(([, e]) => !category || e.category === category)
    .map(([name, e]) => ({
      name,
      category: e.category,
      status: e.status ?? "stable",
      importPath: importPathFor(e),
      subpath: e.subpath ?? null,
      css: e.css ?? null,
      unresolved: Boolean(e.unresolved),
      slots: componentSlots(name, e),
    }));

function componentDetail(name) {
  const entry = entries[name];
  if (!entry) return { error: `unknown component ${name}`, known: Object.keys(entries).sort() };
  const path = importPathFor(entry);
  return {
    name,
    ...entry,
    importPath: path,
    slots: componentSlots(name, entry),
    usage: `import { ${name} } from "${path}";\n\n<${name}>…</${name}>`,
    themeUsage: `<MeyTheme theme="porcelain">\n  <${name}>…</${name}>\n</MeyTheme>`,
  };
}

const themeList = () =>
  Object.entries(themes).map(([id, t]) => ({ id, ...t }));

function themeDetail(id) {
  const t = themes[id];
  if (!t) return { error: `unknown theme ${id}`, known: Object.keys(themes).sort() };
  return { id, ...t, tokens: themeCssVars(join(uiRoot, t.css)) };
}

function validate(file) {
  const issues = [];
  const manifestKeys = Object.keys(entries).sort();
  const generated = genKeys().sort();
  if (JSON.stringify(manifestKeys) !== JSON.stringify(generated)) {
    issues.push("manifest entries and src/brand/keys.gen.ts disagree — run `pnpm --filter @meymatrix/ui gen`");
  }
  const baseCss = themeCssVars(join(uiRoot, "src/themes/base/theme.css"));
  for (const token of requiredTokens) {
    if (!(token in baseCss)) issues.push(`base theme does not define required token ${token}`);
  }
  for (const [id, t] of Object.entries(themes)) {
    const cssPath = join(uiRoot, t.css);
    if (!existsSync(cssPath)) {
      issues.push(`theme ${id} css missing at ${t.css}`);
      continue;
    }
    for (const name of Object.keys(themeCssVars(cssPath))) {
      if (!isL2Token(name) && !name.startsWith("--mey-button") && !name.startsWith("--mey-card")) {
        issues.push(`theme ${id} declares non-schema token ${name}`);
      }
    }
  }
  if (file) {
    const abs = file.startsWith("/") ? file : join(citadelRoot, file);
    if (!existsSync(abs)) {
      issues.push(`file not found: ${file}`);
    } else {
      const src = readFileSync(abs, "utf8");
      for (const m of src.matchAll(/(--mey-[a-z0-9-]+)/g)) {
        const name = m[1];
        if (!isL2Token(name) && !name.startsWith("--mey-button") && !name.startsWith("--mey-card")) {
          issues.push(`${file}: unknown L2 token ${name} (schema: src/tokens.ts)`);
        }
      }
      if (/--color-accent\s*[:=]/.test(src)) issues.push(`${file}: sets legacy --color-accent — write L2 (--mey-accent) instead`);
      if (/@meymatrix\/ui\/[a-z-]+"/.test(src) && !/@meymatrix\/ui\/theme/.test(src)) {
        issues.push(`${file}: deep-imports a ui subpath — prefer the root "@meymatrix/ui" barrel`);
      }
    }
  }
  return { ok: issues.length === 0, issues };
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
    note: "Copy these verbatim, then swap the theme pack in both globals.css and AppShell.",
  };
};

function themeDraft(a = {}) {
  const id = a.id ?? "draft";
  const modes = a.modes?.length ? a.modes : ["light"];
  const v = (key, fallback) => a[key] ?? fallback;
  const block = (mode, vals) =>
    `[data-mey-theme="${id}"]${mode ? `[data-mey-mode="${mode}"]` : ""} {\n  color-scheme: ${mode ?? modes[0]};\n${Object.entries(vals)
      .map(([k, val]) => `  ${k}: ${val};`)
      .join("\n")}\n}`;
  const light = {
    "--mey-bg": v("bg", "#faf8f6"),
    "--mey-surface": v("surface", "#ffffff"),
    "--mey-surface-muted": v("surfaceMuted", "#f3edea"),
    "--mey-overlay": v("surface", "#ffffff"),
    "--mey-line": v("line", "#e8d5d0"),
    "--mey-line-strong": v("line", "#e8d5d0"),
    "--mey-text": v("text", "#1a0b0b"),
    "--mey-text-muted": v("textMuted", "#6f5a58"),
    "--mey-text-contrast": v("accentInk", "#ffffff"),
    "--mey-accent": v("accent", a.identityAccent ?? "#737373"),
    "--mey-accent-ink": v("accentInk", "#ffffff"),
    "--mey-accent2": v("accent2", v("accent", "#737373")),
    "--mey-highlight": v("highlight", v("surfaceMuted", "#f3edea")),
    "--mey-highlight-ink": v("text", "#1a0b0b"),
    "--mey-ring": v("accent", "#737373"),
    "--mey-danger": v("danger", "#dc2626"),
    "--mey-element-accent": a.identityAccent ?? v("accent", "#737373"),
    "--mey-radius-md": v("radiusMd", "0.625rem"),
    "--mey-font-heading": v("fontHeading", '"Inter", system-ui, sans-serif'),
    "--mey-font-body": v("fontBody", '"Inter", system-ui, sans-serif'),
  };
  const parts = [block(null, light)];
  if (modes.includes("dark") && modes.includes("light")) {
    parts.push(
      block("dark", {
        "--mey-bg": "#0a0a0a",
        "--mey-surface": "#141414",
        "--mey-surface-muted": "#262626",
        "--mey-overlay": "#141414",
        "--mey-line": "rgba(255, 255, 255, 0.1)",
        "--mey-line-strong": "rgba(255, 255, 255, 0.15)",
        "--mey-text": "#fafafa",
        "--mey-text-muted": "#a3a3a3",
        "--mey-text-contrast": "#0a0a0a",
        "--mey-accent-ink": "#ffffff",
        "--mey-highlight": "#262626",
        "--mey-highlight-ink": "#fafafa",
        "--mey-danger": "#e04a4a",
      }),
    );
  }
  return {
    id,
    identity: a.identity ?? "none",
    modes,
    css: parts.join("\n\n") + "\n",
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
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, a.css);
  return {
    written: `src/themes/${id}/theme.css`,
    next: [
      `add a "${id}" entry to the themes object in mey.manifest.mjs (identity: ${a.identity ?? "?"}, modes: ${(a.modes ?? []).join(", ")})`,
      "run: pnpm --filter @meymatrix/ui gen",
      "import it in the app: @import \"@meymatrix/ui/themes/" + id + "\" and bind theme=\"" + id + "\" on MeyShell",
    ],
  };
}

function newComponent(a = {}) {
  const raw = (a.name ?? "").replace(/^Mey/, "");
  if (!/^[A-Z][A-Za-z0-9]*$/.test(raw)) return { error: "name must be PascalCase (with or without the Mey prefix)" };
  const name = `Mey${raw}`;
  const file = join(uiRoot, "src/components", `${name}.tsx`);
  if (existsSync(file)) return { error: `${name} already exists` };
  if (entries[name]) return { error: `${name} is already in the manifest` };
  const category = a.category ?? "pattern";
  const kebabName = kebab(name);
  const tsx = `"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./mey-${kebabName}.css";

export interface ${name}Props extends HTMLAttributes<HTMLDivElement> {
  /** Deprecated styling vocabulary — prefer a theme. Falls back to MeyProvider. */
  element?: MeyElement;
  children?: ReactNode;
}

export interface ${name}ImplProps extends ${name}Props {
  element: MeyElement;
}

/** ${name} — scaffolded by the MeyMatrix MCP. Define the slot contract in
 * mey-${kebabName}.css (slots re-derived from L2, never inherited). */
export function ${name}({ element: elementProp, className, style, children, ...rest }: ${name}Props) {
  const element = resolveMeyElement(elementProp, useMeyElement(), "${name}");
  const theme = useMeyElementTheme(element);
  return (
    <div
      className={className}
      style={{ ...theme.vars, ...style } as CSSProperties}
      data-mey-${kebabName}
      data-element={element}
      {...rest}
    >
      {children}
    </div>
  );
}
`;
  const css = `/* ${name} — slot contract (re-derived from L2 in @layer components):
 *   --mey-${kebabName}-bg
 *   --mey-${kebabName}-ink
 */
@layer components {
  :where([data-mey-${kebabName}]) {
    --mey-${kebabName}-bg: var(--mey-surface, var(--card, #141414));
    --mey-${kebabName}-ink: var(--mey-text, var(--foreground, #fafafa));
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
  let gen = "skipped";
  try {
    execFileSync("node", [join(here, "gen.mjs")], { cwd: uiRoot, stdio: "pipe" });
    gen = "ok";
  } catch {
    gen = "failed — run pnpm --filter @meymatrix/ui gen";
  }
  return {
    written: [`src/components/${name}.tsx`, `src/components/mey-${kebabName}.css`],
    manifest: "entry added",
    gen,
    next: "fill in props/slots, then run mey_validate on the new files",
  };
}

/* ---------- MCP plumbing ---------- */

const TOOLS = [
  { name: "mey_components", description: "List kit components (optionally by category) with import paths, slots and status.", inputSchema: { type: "object", properties: { category: { type: "string" } } }, run: (a) => componentList(a) },
  { name: "mey_component", description: "One component's contract: props summary, token slots, data hooks, import path, usage snippet.", inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] }, run: (a) => componentDetail(a.name) },
  { name: "mey_themes", description: "List theme packs with identity, modes and extends.", inputSchema: { type: "object", properties: {} }, run: () => themeList() },
  { name: "mey_theme", description: "One theme pack resolved: metadata plus every declared token value.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] }, run: (a) => themeDetail(a.id) },
  { name: "mey_tokens", description: "The canonical L2 token schema (names, descriptions, wildcards, required set).", inputSchema: { type: "object", properties: {} }, run: () => ({ tokens: tokenSpecs, wildcards: wildcardSpecs, required: requiredTokens }) },
  { name: "mey_usage", description: "A paste-ready usage snippet for a component, optionally inside a MeyTheme scope.", inputSchema: { type: "object", properties: { name: { type: "string" }, theme: { type: "string" } }, required: ["name"] }, run: (a) => componentDetail(a.name) },
  { name: "mey_starter", description: "The canonical new-app starter set: globals.css contract, transpilePackages config, shell wrapper.", inputSchema: { type: "object", properties: {} }, run: () => starter() },
  { name: "mey_validate", description: "Contract checks: manifest/gen freshness, base completeness, theme token allowlist; optionally lint one file.", inputSchema: { type: "object", properties: { file: { type: "string" } } }, run: (a) => validate(a?.file) },
  { name: "mey_theme_draft", description: "Generate a complete draft theme.css from design choices. Required tokens always filled; unknown tokens impossible.", inputSchema: { type: "object", properties: { id: { type: "string" }, identity: { type: "string" }, modes: { type: "array", items: { type: "string" } }, accent: { type: "string" }, bg: { type: "string" }, text: { type: "string" } }, required: ["id"] }, run: (a) => themeDraft(a) },
  { name: "mey_new_theme", description: "WRITE: create src/themes/<id>/theme.css from approved draft CSS. Requires approval.", inputSchema: { type: "object", properties: { id: { type: "string" }, identity: { type: "string" }, modes: { type: "array", items: { type: "string" } }, css: { type: "string" } }, required: ["id", "css"] }, run: (a) => newTheme(a) },
  { name: "mey_new_component", description: "WRITE: scaffold a component (tsx + slot css + manifest entry + regenerate). Requires approval.", inputSchema: { type: "object", properties: { name: { type: "string" }, category: { type: "string" } }, required: ["name"] }, run: (a) => newComponent(a) },
];

const INSTRUCTIONS =
  "MeyMatrix kit registry. Consult mey_components/mey_component before writing new UI; never hand-copy a component. prefer mey_new_component/mey_new_theme generators. Themes bind via theme= on MeyShell/MeyTheme; identity is theme metadata. Validate with mey_validate before finishing. The manifest (mey.manifest.mjs) is the source of truth — this server derives everything from it.";

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function handle(msg) {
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
        const data = tool.run(params?.arguments ?? {});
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
  handle(msg);
});
process.stderr.write("meymatrix MCP server ready (stdio)\n");
