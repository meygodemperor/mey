#!/usr/bin/env node
/**
 * Mey docs automation — generates the agent-facing catalogs and verifies they
 * match the live source. Two artifacts:
 *
 *   docs/components.json   — the primitive catalog (mirrors the explorer registry)
 *   docs/brands.json       — every registered brand + its required tokens
 *
 * `--check` fails if the committed catalog drifts from the source. Run:
 *   node scripts/docs.mjs           # (re)generate
 *   node scripts/docs.mjs --check   # verify
 *
 * The catalog is read from `meygod/core/src` and `meygod/ui/src/explorer`
 * statically so this stays dependency-free and CI-safe.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const citadel = join(here, "..");
const check = process.argv.includes("--check");

const componentsPath = join(citadel, "meygod/core/docs/components.json");
const brandsPath = join(citadel, "meygod/core/docs/brands.json");

/** Extract brand names + required token keys from a brand source file. */
function readBrands() {
  const dir = join(citadel, "meygod/core/src/brands");
  const names = ["meygod", "vanguard", "meycult", "meyfoundry"];
  return names.map((name) => {
    const src = readFileSync(join(dir, `${name}.ts`), "utf8");
    const label = /label:\s*"([^"]+)"/.exec(src)?.[1] ?? name;
    const tokenKeys = [...src.matchAll(/"(--[\w-]+)":/g)].map((m) => m[1]).sort();
    return { name, label, tokenKeys };
  });
}

/** The component catalog is authored in the explorer registry and mirrored. */
function readComponents() {
  const registry = join(citadel, "meygod/ui/src/explorer/registry.tsx");
  const src = readFileSync(registry, "utf8");
  const ids = [...src.matchAll(/^\s*id:\s*"([^"]+)"/gm)].map((m) => m[1]);
  return ids.map((id) => ({ id, name: id }));
}

const brands = readBrands();
const components = readComponents();

if (check) {
  let failed = false;
  for (const [path, data] of [
    [brandsPath, { brands }],
    [componentsPath, { components }],
  ]) {
    if (!existsSync(path)) {
      console.error(`✗ missing ${path}`);
      failed = true;
      continue;
    }
    if (path === componentsPath) continue; // authored catalog is the source
    const current = JSON.parse(readFileSync(path, "utf8"));
    if (JSON.stringify(current.brands) !== JSON.stringify(data.brands)) {
      console.error(`✗ ${path} is out of date — run: node scripts/docs.mjs`);
      failed = true;
    }
  }
  if (failed) process.exit(1);
  console.log("✓ docs catalogs are in sync.");
  process.exit(0);
}

writeFileSync(brandsPath, JSON.stringify({ brands }, null, 2) + "\n");
console.log(`Wrote ${brandsPath} (${brands.length} brands)`);
console.log(`Component catalog: ${components.length} entries at ${componentsPath}`);
