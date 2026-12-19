#!/usr/bin/env node
/**
 * foundry-bake — offline channel-packed emblem mask bake (nextgen-2
 * T1.5; Research A §C.4). Three SVG layers (fill / keyline / accent)
 * rasterized deterministically with sharp's librsvg at 1024-2048px
 * and packed into ONE PNG: R=fill mask, G=keyline mask, B=accent
 * mask, A=coverage. This kills the headless `fillText` font lottery
 * (the S-shield letter varies by host fonts in-browser) — bake once
 * in Node, ship the PNG. Pure channel math mirrors
 * `packMaskChannels` in src/foundry/materials.ts (golden-tested).
 *
 *   node tooling/foundry-bake/bake-emblem.mjs --out packed.png
 *       [--fill fill.svg] [--keyline key.svg] [--accent accent.svg]
 *       [--size 1024]
 */
import sharp from "sharp";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const opt = (name, fb) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fb;
};
const out = opt("--out");
if (!out) {
  console.error("usage: bake-emblem.mjs --out packed.png [--fill svg] [--keyline svg] [--accent svg] [--size N]");
  process.exit(2);
}
const size = Number(opt("--size", 1024));

async function layerBuffer(file) {
  if (!file) return new Uint8Array(size * size).fill(0);
  // sharp rasterizes SVG via librsvg at the requested density; force
  // exact output size so all layers register pixel-perfectly.
  const buf = await sharp(await readFile(file))
    .resize(size, size, { fit: "fill" })
    .grayscale()
    .raw()
    .toBuffer();
  return buf;
}

const [r, g, b] = await Promise.all([
  layerBuffer(opt("--fill")),
  layerBuffer(opt("--keyline")),
  layerBuffer(opt("--accent")),
]);
const rgba = Buffer.alloc(size * size * 4);
const coverage = { r: 0, g: 0, b: 0 };
for (let i = 0; i < size * size; i++) {
  rgba[i * 4] = r[i];
  rgba[i * 4 + 1] = g[i];
  rgba[i * 4 + 2] = b[i];
  rgba[i * 4 + 3] = Math.min(255, r[i] + g[i] + b[i]);
  if (r[i] > 8) coverage.r++;
  if (g[i] > 8) coverage.g++;
  if (b[i] > 8) coverage.b++;
}
await mkdir(dirname(out), { recursive: true });
await sharp(rgba, { raw: { width: size, height: size, channels: 4 } })
  .png()
  .toFile(out);
const total = size * size;
const stats = {
  out,
  size,
  channels: {
    rFillPct: +((coverage.r / total) * 100).toFixed(2),
    gKeylinePct: +((coverage.g / total) * 100).toFixed(2),
    bAccentPct: +((coverage.b / total) * 100).toFixed(2),
  },
};
await writeFile(out.replace(/\.png$/i, ".json"), JSON.stringify(stats, null, 2) + "\n");
console.log(`✓ ${out} ${JSON.stringify(stats.channels)}`);
