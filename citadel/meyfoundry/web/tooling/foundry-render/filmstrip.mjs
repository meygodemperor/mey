#!/usr/bin/env node
/**
 * Loop-over-loop filmstrip contact sheet (nextgen-2 T4.3): every
 * round-loop front render for a character composited into ONE
 * horizontal strip (sharp), so regressions/improvements read at a
 * glance (Athenaion side-by-side habit).
 *
 *   node tooling/foundry-render/filmstrip.mjs --character batman [--angle front] [--max 12]
 * Out: shots/<character>/filmstrip-<angle>.png + .json manifest.
 */
import sharp from "sharp";
import { readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fb) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fb;
};
const character = opt("--character", "batman");
const angle = opt("--angle", "front");
const max = Number(opt("--max", 12));
const cellH = 384;

const base = join(appDir, "shots", character);
if (!existsSync(base)) {
  console.error(`no shots dir for ${character}`);
  process.exit(2);
}
const dirs = (await readdir(base, { withFileTypes: true }))
  .filter((d) => d.isDirectory() && !d.name.startsWith("part-") && !d.name.startsWith("battery"))
  .map((d) => d.name)
  .sort((a, b) => a.localeCompare(b))
  .sort((a, b) => Number(a.startsWith("nextgen2")) - Number(b.startsWith("nextgen2")));
const frames = [];
for (const d of dirs) {
  const f = join(base, d, `${angle}.png`);
  if (existsSync(f)) frames.push({ loop: d, file: f });
}
const picked = frames.slice(-max);
if (!picked.length) {
  console.error(`no ${angle}.png frames under shots/${character}/`);
  process.exit(2);
}
const tiles = [];
let totalW = 0;
for (const fr of picked) {
  const buf = await sharp(fr.file).resize({ height: cellH }).png().toBuffer();
  const md = await sharp(buf).metadata();
  tiles.push({ input: buf, left: totalW, top: 0 });
  totalW += md.width + 4;
}
const outPng = join(base, `filmstrip-${angle}.png`);
await sharp({
  create: { width: totalW, height: cellH, channels: 3, background: "#111111" },
})
  .composite(tiles)
  .png()
  .toFile(outPng);
const manifest = { character, angle, frames: picked.map((f) => f.loop), out: outPng };
await writeFile(
  join(base, `filmstrip-${angle}.json`),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(`✓ ${outPng} (${picked.length} frames: ${picked.map((f) => f.loop).join(", ")})`);
