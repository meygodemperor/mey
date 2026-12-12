#!/usr/bin/env node
/**
 * contact-sheet — one montage PNG from image files/directories.
 *
 *   node scripts/contact-sheet.mjs shots/a.png shots/b.png --out sheet.png
 *   node scripts/contact-sheet.mjs meymatrix/dev/public/inspire/flare --out /tmp/sheet.png --cols 3
 *   node scripts/contact-sheet.mjs dir1 dir2/file.png --out sheet.png --no-labels --cell-width 260
 *
 * Builds ONE contact-sheet PNG (HTML grid → headless Chromium screenshot,
 * same approach as commons-candidates.mjs / gen-icons; no new deps) so a
 * whole screenshot batch reviews in a single image read (Round 17:
 * 59 single PNG reads cost 5.7 min; mega-sweeps burned 368s + 310s).
 * The grid HTML is always written next to --out (as .sheet.html) with
 * absolute file:// image URLs, so it stays openable on its own.
 *
 * Inputs: image files and/or directories (directories contribute their
 * image files, sorted by name; --recursive walks subdirs). Missing or
 * non-image inputs are reported and skipped, never a stack trace. Exit 1
 * when no usable image was found, or when no PNG could be produced
 * (Chromium absent/failed — HTML fallback path is printed).
 *
 * Options:
 *   --out <png>          contact-sheet path (default ./contact-sheet.png)
 *   --cols <n>           grid columns (default 4)
 *   --cell-width <px>    cell width (default 320)
 *   --cell-height <px>   image area height inside a cell (default 240)
 *   --title <text>       sheet heading (default "Contact sheet")
 *   --labels             caption each cell (default ON)
 *   --no-labels          no captions
 *   --label <text>       custom caption, repeatable, in input order
 *                        (applied only when the count matches the images)
 *   --labels-file <json> { "basename.png": "caption", "path/to.png": "…" }
 *   --recursive          walk input directories recursively
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);

const VALUE_OPTS = new Set(["--out", "--output", "--cols", "--cell-width", "--cell-height", "--title", "--labels-file", "--label"]);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
function allOptValues(name) {
  const out = [];
  for (let i = 0; i < args.length; i++) if (args[i] === name && args[i + 1] !== undefined) out.push(args[i + 1]);
  return out;
}
const outPath = resolve(opt("--out", opt("--output", join(process.cwd(), "contact-sheet.png"))));
const cols = Math.max(1, Number(opt("--cols", "4")) || 4);
const cellW = Math.max(80, Number(opt("--cell-width", "320")) || 320);
const cellH = Math.max(60, Number(opt("--cell-height", "240")) || 240);
const title = opt("--title", "Contact sheet");
const showLabels = !args.includes("--no-labels");
const recursive = args.includes("--recursive");
const customLabels = allOptValues("--label");

if (args.includes("--help") || args.includes("-h")) {
  console.log("usage: node scripts/contact-sheet.mjs <image|dir>... [--out sheet.png] [--cols 4] [--no-labels] [--label text ...] [--labels-file map.json] [--recursive]");
  process.exit(0);
}

const IMG_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".svg", ".bmp"]);

/* ---- inputs ------------------------------------------------------------- */
const inputs = args.filter((a, i) => !a.startsWith("-") && (i === 0 || !VALUE_OPTS.has(args[i - 1])));
if (!inputs.length) {
  console.error(
    "usage: node scripts/contact-sheet.mjs <image|dir>... [--out sheet.png] [--cols 4] [--labels/--no-labels]\n" +
    "       node scripts/contact-sheet.mjs shots/ --out sheet.png --cols 3 --label \"before\" --label \"after\"",
  );
  process.exit(1);
}

let labelsFile = {};
const labelsFilePath = opt("--labels-file");
if (labelsFilePath) {
  try {
    labelsFile = JSON.parse(readFileSync(labelsFilePath, "utf8"));
  } catch (e) {
    console.error(`✗ --labels-file ${labelsFilePath}: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}

const skipped = [];
const images = [];
const seen = new Set();
function addImage(full) {
  const abs = resolve(full);
  if (seen.has(abs)) return;
  seen.add(abs);
  images.push(abs);
}
function walkDir(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    skipped.push(`${dir}: unreadable (${e instanceof Error ? e.message : String(e)})`);
    return;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (recursive) walkDir(full);
    } else if (IMG_EXT.has(extname(e.name).toLowerCase())) {
      addImage(full);
    }
  }
}
for (const input of inputs) {
  if (!existsSync(input)) {
    skipped.push(`${input}: not found`);
    continue;
  }
  const st = statSync(input);
  if (st.isDirectory()) walkDir(input);
  else if (IMG_EXT.has(extname(input).toLowerCase())) addImage(input);
  else skipped.push(`${input}: not an image file`);
}

if (!images.length) {
  for (const s of skipped) console.error(`✗ skip: ${s}`);
  console.error("✗ no usable images — nothing to montage.");
  process.exit(1);
}

/* ---- captions ----------------------------------------------------------- */
function pngDims(abs) {
  try {
    const buf = readFileSync(abs);
    // PNG signature (8 bytes) + IHDR length/type (8) → width/height BE uint32.
    if (buf.length >= 24 && buf.toString("ascii", 1, 4) === "PNG") {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
  } catch { /* dims are decoration */ }
  return null;
}
function labelFor(abs, idx) {
  if (!showLabels) return null;
  if (customLabels.length === images.length) return customLabels[idx];
  const byPath = labelsFile[abs] ?? labelsFile[resolve(abs)];
  if (byPath) return String(byPath);
  const byBase = labelsFile[basename(abs)];
  if (byBase) return String(byBase);
  const dims = pngDims(abs);
  return dims ? `${basename(abs)} · ${dims.width}×${dims.height}` : basename(abs);
}
if (customLabels.length && customLabels.length !== images.length) {
  console.error(`! --label given ${customLabels.length} time(s) for ${images.length} image(s); custom labels ignored (counts must match)`);
}

/* ---- sheet html --------------------------------------------------------- */
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function sheetHtml() {
  const gap = 10, pad = 14;
  const captionH = showLabels ? 34 : 0;
  const rows = Math.ceil(images.length / cols);
  const width = cols * cellW + (cols - 1) * gap + pad * 2;
  const height = 58 + rows * (cellH + captionH + gap) + pad + 24;
  const cells = images.map((abs, i) => {
    const label = labelFor(abs, i);
    return `
      <figure style="margin:0;width:${cellW}px">
        <div style="height:${cellH}px;display:flex;align-items:center;justify-content:center;background:#8882;overflow:hidden">
          <img src="${pathToFileURL(abs).href}" alt="" style="max-width:100%;max-height:100%">
        </div>
        ${label !== null ? `<figcaption style="font:11px/1.35 sans-serif;padding:4px 2px;color:#222;word-break:break-word">${esc(label)}</figcaption>` : ""}
      </figure>`;
  }).join("\n");
  const html = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#fff;color:#111">
<div style="padding:${pad}px;max-width:${width - pad * 2}px">
  <h1 style="font:700 18px sans-serif;margin:4px 0 2px">${esc(title)}</h1>
  <p style="font:12px sans-serif;color:#666;margin:0">${images.length} image(s) · ${cols} column(s) · ${esc(inputs.join(" "))}</p>
  <div style="display:flex;flex-wrap:wrap;gap:${gap}px;margin-top:10px">${cells}
  </div>
</div></body></html>`;
  return { html, width, height };
}

function findChrome() {
  if (process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  for (const bin of ["chromium", "google-chrome", "chromium-browser"]) {
    try { return execFileSync("which", [bin], { encoding: "utf8" }).trim(); } catch { /* next */ }
  }
  return null;
}

/* ---- run ---------------------------------------------------------------- */
const { html, width, height } = sheetHtml();
const htmlPath = outPath.replace(/\.(png|jpe?g|webp)$/i, "") + ".sheet.html";
writeFileSync(htmlPath, html);

const chrome = findChrome();
let pngOk = false;
let note;
if (chrome) {
  try {
    execFileSync(chrome, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
      `--screenshot=${outPath}`, `--window-size=${width},${height}`, `file://${htmlPath}`,
    ], { stdio: "ignore", timeout: 60000 });
    pngOk = existsSync(outPath);
    note = pngOk ? `contact sheet: ${outPath} (${width}×${height}, ${images.length} image(s))` : `Chromium ran but wrote no PNG — grid HTML at ${htmlPath}`;
  } catch (e) {
    note = `Chromium screenshot failed (${e instanceof Error ? e.message : String(e)}) — grid HTML written to ${htmlPath}`;
  }
} else {
  note = `no Chromium found (looked for chromium/google-chrome/chromium-browser; set CHROME_BIN) — grid HTML written to ${htmlPath} (open it, or re-run with CHROME_BIN set for a PNG)`;
}

for (const s of skipped) console.log(`✗ skip: ${s}`);
for (const [i, abs] of images.entries()) console.log(`• ${labelFor(abs, i) ?? basename(abs)}`);
console.log(note);
console.log(`html: ${htmlPath}`);
process.exit(pngOk ? 0 : 1);
