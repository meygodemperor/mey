#!/usr/bin/env node
/**
 * gen-icons — render a Mey app icon set from a logo source.
 *
 *   node scripts/gen-icons.mjs --src <logo.png> --out <app>/public/icons [--bg #faf8f6]
 *
 * Needs ImageMagick (`convert`). Maskable gets safe-zone padding on the
 * background so the eye survives the platform crop; apple-touch is flattened
 * (no transparency allowed).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    src: { type: "string" },
    out: { type: "string" },
    bg: { type: "string", default: "#faf8f6" },
  },
});
if (!values.src || !values.out) {
  console.error("usage: gen-icons.mjs --src <logo.png> --out <icons-dir> [--bg #faf8f6]");
  process.exit(1);
}
mkdirSync(values.out, { recursive: true });

const run = (args) => execFileSync("convert", args, { stdio: "inherit" });
const { src, out, bg } = values;

run([src, "-resize", "192x192", `${out}/icon-192.png`]);
run([src, "-resize", "512x512", `${out}/icon-512.png`]);
// Maskable: artwork at 80% on the background — the outer 20% is expendable.
run([src, "-resize", "410x410", "-background", bg, "-gravity", "center", "-extent", "512x512", `${out}/icon-maskable-512.png`]);
run([src, "-resize", "180x180", "-background", "#ffffff", "-flatten", `${out}/apple-touch-icon.png`]);
run([src, "-define", "icon:auto-resize=16,32,48", `${out}/../favicon.ico`]);
console.log(`icons → ${out}`);
