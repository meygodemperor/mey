#!/usr/bin/env node
/**
 * gen-icons — regenerate favicon + PWA icons from the app emblem.
 *
 * Reads src/lib/emblem-data.json (written by scripts/new-app.mjs from
 * the bound element's emblem geometry + pack colors) and writes:
 *   public/favicon.svg            (always — emblem on transparent)
 *   public/icons/icon-192.png     (Chromium screenshot when available)
 *   public/icons/icon-512.png
 *   public/icons/icon-maskable-512.png  (eye at 60% on solid ground)
 *   public/icons/apple-touch-icon.png   (180, solid ground)
 *
 * Without Chromium the PNGs keep whatever the template shipped and a
 * warning is printed — the SVG favicon still lands. Re-run any time
 * after changing element/pack: node scripts/gen-icons.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, "..");
const dataPath = join(appRoot, "src/lib/emblem-data.json");

if (!existsSync(dataPath)) {
  console.error("✗ src/lib/emblem-data.json missing — scaffold with scripts/new-app.mjs (it writes this file).");
  process.exit(1);
}
const { shape, eye, pupil, tightViewBox, accent, bg } = JSON.parse(readFileSync(dataPath, "utf8"));

const paths = `<path d="${shape}" fill="${accent}"/><path d="${eye}" fill="#ffffff"/><circle cx="${pupil.cx}" cy="${pupil.cy}" r="${pupil.r}" fill="${bg}"/>`;
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${tightViewBox}">${paths}</svg>\n`;
writeFileSync(join(appRoot, "public/favicon.svg"), favicon);
console.log("✓ public/favicon.svg (emblem eye)");

const iconSvg = (size, padRatio) => {
  const pad = Math.round(size * padRatio);
  const inner = size - pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${bg}"/><svg x="${pad}" y="${pad}" width="${inner}" height="${inner}" viewBox="${tightViewBox}" preserveAspectRatio="xMidYMid meet">${paths}</svg></svg>`;
};

function findChrome() {
  if (process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  for (const bin of ["chromium", "google-chrome", "chromium-browser"]) {
    try {
      return execFileSync("which", [bin], { encoding: "utf8" }).trim();
    } catch { /* next */ }
  }
  return null;
}

const chrome = findChrome();
if (!chrome) {
  console.warn("! no Chromium found — PNG icons left as shipped; favicon.svg is generated. Install chromium (or set CHROME_BIN) and re-run for branded PNGs.");
  process.exit(0);
}

const tmp = mkdtempSync(join(tmpdir(), "mey-icons-"));
const jobs = [
  { out: "public/icons/icon-192.png", size: 192, pad: 0.12 },
  { out: "public/icons/icon-512.png", size: 512, pad: 0.12 },
  { out: "public/icons/icon-maskable-512.png", size: 512, pad: 0.2 },
  { out: "public/icons/apple-touch-icon.png", size: 180, pad: 0.1 },
];
for (const job of jobs) {
  const htmlPath = join(tmp, `icon-${job.size}-${job.pad}.html`);
  const pngPath = join(appRoot, job.out);
  writeFileSync(htmlPath, `<!doctype html><html><body style="margin:0">${iconSvg(job.size, job.pad)}</body></html>`);
  execFileSync(chrome, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    `--screenshot=${pngPath}`, `--window-size=${job.size},${job.size}`, `file://${htmlPath}`,
  ], { stdio: "ignore", timeout: 30000 });
  console.log(`✓ ${job.out} (${job.size}px)`);
}
console.log("icons done.");
