#!/usr/bin/env node
/**
 * Mey token pipeline (Phase 0: extract + validate).
 *
 * Reads the W3C DTCG source (`tokens/tokens.json`) and verifies that every
 * token is present in the shipped artifacts (`src/styles/theme.css` and
 * `src/tokens.ts`). This keeps one source of truth without rewriting the CSS
 * (the generated-CSS step lands once the token surface is stable).
 *
 * Pure Node — no dependencies. Run: `node tokens/build.mjs`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const dtcg = JSON.parse(readFileSync(join(here, "tokens.json"), "utf8"));
const themeCss = readFileSync(join(root, "src/styles/theme.css"), "utf8");
const tokensTs = readFileSync(join(root, "src/tokens.ts"), "utf8");

/** Flatten DTCG groups into `--<group>-<name>` -> value. */
function flatten(group, obj, out = {}) {
  for (const [key, node] of Object.entries(obj)) {
    if (key.startsWith("$")) continue;
    const name = group ? `${group}-${key}` : key;
    if (node && typeof node === "object" && "$value" in node) out[name] = node.$value;
    else if (node && typeof node === "object") flatten(name, node, out);
  }
  return out;
}

const tokens = flatten("", dtcg);

let failures = 0;
for (const [name, value] of Object.entries(tokens)) {
  const cssVar = `--${name}`;
  if (!themeCss.includes(cssVar)) {
    console.error(`✗ theme.css is missing ${cssVar}`);
    failures++;
  }
  const normalized = String(value);
  if (!themeCss.includes(normalized) && !tokensTs.includes(normalized)) {
    console.error(`✗ no artifact carries the value of ${cssVar} (${normalized})`);
    failures++;
  }
}

console.log(`Checked ${Object.keys(tokens).length} tokens.`);
if (failures > 0) {
  console.error(`\n${failures} token problem(s).`);
  process.exit(1);
}
console.log("✓ tokens.json, theme.css and tokens.ts agree.");
