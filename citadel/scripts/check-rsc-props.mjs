#!/usr/bin/env node
/**
 * RSC boundary lint (grep heuristic) — flag function-typed props passed
 * from a SERVER file to a CLIENT component. Next.js cannot serialize
 * functions across the RSC boundary (only Server Actions, i.e. functions
 * imported from a `"use server"` module, may cross), so an inline arrow
 * or a locally-defined handler handed to a client component fails at
 * runtime — usually discovered in the browser, not the build.
 *
 * What it catches (documented heuristic limits):
 *   - Inline arrows / function expressions as JSX prop values:
 *     `<Client onPick={(x) => go(x)} />`, `onPick={function (x) { … }}`,
 *     `onPick={async () => …}`, and `.bind(` expressions.
 *   - Bare identifiers bound in the SAME server file to an arrow or
 *     function declaration: `const go = (x) => …; <Client onPick={go} />`.
 * What it does NOT catch (known limits, accepted):
 *   - Handlers defined in another module and imported into the server
 *     file (no cross-file alias/dataflow tracing).
 *   - Functions smuggled inside object/array literals, class instances,
 *     Dates/Maps (serializability beyond functions is out of scope).
 *   - JSX built by helper functions or spread props (`<C {...props} />`).
 *   - Re-exported/aliased imports. Relative and `@/` (→ src/) import
 *     specifiers to client/server-action modules are resolved; bare
 *     package imports are treated as unknown (not flagged).
 *
 * Client modules = files whose first statement is `"use client"`;
 * server-action modules = first statement `"use server"` (exempt).
 *
 * Run: `node scripts/check-rsc-props.mjs [--app <dir> …]` (same scoping
 * as check-routes.mjs). Exits 1 on any flag, 2 on bad args, else 0.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve, sep } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

function parseAppScope(argv) {
  const scope = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--app") {
      const v = argv[++i];
      if (!v) {
        console.error("✖ check-rsc-props: --app needs a citadel-relative dir (e.g. --app meyfoundry/web)");
        process.exit(2);
      }
      scope.push(v);
    } else if (a.startsWith("--app=")) {
      scope.push(a.slice("--app=".length));
    } else if (a === "-h" || a === "--help") {
      console.log("usage: node scripts/check-rsc-props.mjs [--app <citadel-relative-dir> …]\n  no --app = every registry app + meymatrix/dev; flags function props passed from server files to client components.");
      process.exit(0);
    } else {
      console.error(`✖ check-rsc-props: unknown arg "${a}" — usage: node scripts/check-rsc-props.mjs [--app <dir> …]`);
      process.exit(2);
    }
  }
  return scope.map((s) => s.replace(/^\.\//, "").replace(/\/+$/, "")).filter(Boolean);
}

const APP_SCOPE = parseAppScope(process.argv.slice(2));
for (const dir of APP_SCOPE) {
  if (!existsSync(join(root, dir))) {
    console.error(`✖ check-rsc-props: --app dir does not exist: ${dir} (citadel-relative)`);
    process.exit(2);
  }
}

const registryApps = readFileSync(join(root, "scripts/projects.tsv"), "utf8")
  .split("\n")
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => l.split("\t")[1]);
const APPS = APP_SCOPE.length ? APP_SCOPE : [...registryApps, "meymatrix/dev"];

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "node_modules" || e.name === ".next") continue;
      walk(p, out);
    } else if (/\.(tsx|ts)$/.test(e.name) && !/\.d\.ts$/.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

/** First-statement directive ("use client" / "use server"). Leading
 * whitespace and comments (line + block, however long) are skipped —
 * Next.js allows them before the directive; anything else first means
 * no directive. */
function directiveOf(src, name) {
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") { i++; continue; }
    if (ch === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      if (end === -1) return null;
      i = end + 2;
      continue;
    }
    break;
  }
  return new RegExp(`^["']${name}["']`).test(src.slice(i)) ? name : null;
}

/** Resolve an import specifier from a file inside appDir to a local file. */
function resolveImport(fromFile, spec, appDir) {
  let base = null;
  if (spec.startsWith("./") || spec.startsWith("../")) base = resolve(dirname(fromFile), spec);
  else if (spec.startsWith("@/")) base = join(appDir, "src", spec.slice(2));
  else return null; // bare package — unknown, never flagged
  for (const cand of [base, base + ".tsx", base + ".ts", join(base, "index.tsx"), join(base, "index.ts")]) {
    try {
      if (statSync(cand).isFile()) return cand;
    } catch { /* keep probing */ }
  }
  return null;
}

const IMPORT_RE = /import\s+(?:type\s+)?(?:\{([^}]*)\}|([A-Za-z_$][\w$]*))?\s*(?:,\s*\{([^}]*)\})?\s*from\s*["']([^"']+)["']/g;
const ARROW_RE = /^(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/;
const FN_RE = /^(?:async\s+)?function\b/;

/** Identifiers in `srcFile` bound to a local arrow/function (same-file). */
function localFunctionIds(src) {
  const ids = new Set();
  for (const m of src.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/g)) ids.add(m[1]);
  for (const m of src.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s+)?function\b/g)) ids.add(m[1]);
  for (const m of src.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)) ids.add(m[1]);
  return ids;
}

/** Scan JSX opening tags; call visit(tagName, attrName, expr, index). */
function scanJsx(src, visit) {
  const tagRe = /<([A-Z][A-Za-z0-9]*)/g;
  let m;
  while ((m = tagRe.exec(src))) {
    const name = m[1];
    let i = tagRe.lastIndex;
    let braceDepth = 0;
    let quote = null;
    while (i < src.length) {
      const ch = src[i];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === "{") {
        braceDepth++;
      } else if (ch === "}") {
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (ch === ">" && braceDepth === 0) {
        break;
      }
      i++;
    }
    const tagText = src.slice(tagRe.lastIndex, i);
    const attrRe = /([A-Za-z_][\w.-]*)\s*=\s*\{/g;
    let a;
    while ((a = attrRe.exec(tagText))) {
      const exprStart = tagRe.lastIndex + a.index + a[0].length;
      let depth = 1;
      let j = exprStart;
      let q = null;
      while (j < src.length && depth > 0) {
        const c = src[j];
        if (q) {
          if (c === q) q = null;
        } else if (c === '"' || c === "'" || c === "`") {
          q = c;
        } else if (c === "{") depth++;
        else if (c === "}") depth--;
        j++;
      }
      visit(name, a[1], src.slice(exprStart, j - 1), m.index);
    }
    tagRe.lastIndex = i + 1;
  }
}

const lineOf = (src, idx) => src.slice(0, idx).split("\n").length;

let failures = 0;
let checkedApps = 0;

for (const app of APPS) {
  const appDir = join(root, app);
  const srcDir = join(appDir, "src");
  if (!existsSync(srcDir)) continue;
  checkedApps++;

  const files = walk(srcDir);
  const contents = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
  const isClientFile = (f) => directiveOf(contents.get(f) ?? "", "use client") === "use client";
  const isActionFile = (f) => directiveOf(contents.get(f) ?? "", "use server") === "use server";

  for (const file of files) {
    if (isClientFile(file)) continue; // client→client props are fine
    const src = contents.get(file);
    if (!src.includes("from \"") && !src.includes("from '")) continue;

    // Local names imported from client modules (flag targets) and from
    // server-action modules (exempt — Server Actions may cross).
    const clientNames = new Map(); // localName -> resolved client file
    const actionNames = new Set();
    for (const m of src.matchAll(IMPORT_RE)) {
      const [, named1, def, named2, spec] = m;
      const target = resolveImport(file, spec, appDir);
      if (!target || !contents.has(target)) continue;
      const names = [];
      for (const part of [named1, named2].filter(Boolean)) {
        for (const piece of part.split(",")) {
          const t = piece.trim().replace(/^type\s+/, "");
          if (!t) continue;
          const as = t.split(/\s+as\s+/);
          names.push((as[1] ?? as[0]).trim());
        }
      }
      if (def) names.push(def.trim());
      if (isClientFile(target)) for (const n of names) clientNames.set(n, target);
      else if (isActionFile(target)) for (const n of names) actionNames.add(n);
    }
    if (clientNames.size === 0) continue;

    const fnIds = localFunctionIds(src);
    scanJsx(src, (tag, attr, expr, idx) => {
      if (!clientNames.has(tag)) return;
      const e = expr.trim();
      let why = null;
      if (ARROW_RE.test(e) || FN_RE.test(e)) why = "inline function expression";
      else if (e.includes(".bind(")) why = "bound function (.bind)";
      else if (/^[A-Za-z_$][\w$]*$/.test(e) && fnIds.has(e) && !actionNames.has(e)) why = `locally-defined handler "${e}"`;
      if (why) {
        console.error(`✗ ${relative(root, file)}:${lineOf(src, idx)} <${tag} ${attr}={…}> passes ${why} to client component (${relative(root, clientNames.get(tag))}) — functions cannot cross the RSC boundary (move the handler into the client component or a "use server" action)`);
        failures++;
      }
    });
  }
}

if (checkedApps === 0) {
  console.error("✗ check-rsc-props checked 0 apps — APPS list points at no live app. Fix scripts/check-rsc-props.mjs.");
  process.exit(1);
}
if (failures > 0) {
  console.error(`\n${failures} function prop(s) crossing the RSC boundary.`);
  process.exit(1);
}
console.log(`✓ no function props cross the RSC boundary across ${checkedApps} app(s) (grep heuristic — see header limits).`);
