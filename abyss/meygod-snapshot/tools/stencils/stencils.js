#!/usr/bin/env node
/* MeyGOD sacred glyph stencils — the Twelve.
   All glyph outlines come from the Noto Devanagari TTF glyph data (opentype.js) so
   everything is true cut-ready vector; PNG previews redraw the same path data at 300dpi.

   Outputs:
     out/glyphs-sheet-{style}-{weight}.svg|pdf|png     A3 tracing sheet (4x3 grid)
     out/glyphs/{nn}-{key}.svg                one glyph per 200mm file
     out/symbols/symbols-{01..03}.svg|pdf|png  A4 landscape pages — 4 glyphs per page,
                                               one per corner, max-fit to fill the page
     out/meygod-sacred-twelve-print.pdf       the single print-ready PDF: 3 A4 pages,
                                              merged via pdfunite
     out/3d/all-12.svg|png                     all 12 glyphs, 4x3 grid, real mm — Blender import
     out/3d/plate-{nn}.svg|png                 individual 3D stencils: rounded plate + glyph
                                               cutout, sized to the build plate

   Flags:
     --style=sans|serif      sans = Noto Sans Devanagari, serif = Noto Serif Devanagari
     --weight=Black          any installed Noto weight (Black default)
     --bed=N                 3D build plate size in mm (default 220)
     --out=dir               output dir (default out)
*/

const opentype = require("opentype.js");
const { createCanvas, Path2D } = require("@napi-rs/canvas");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const args = process.argv.slice(2);
const value = (name, dflt) => {
  const a = args.find((x) => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3) : dflt;
};

const STYLE = value("style", "sans");
const WEIGHT = value("weight", "Black");
const OUT = path.resolve(__dirname, value("out", "out"));

const NOTO = "/usr/share/fonts/truetype/noto";
const DEJAVU = "/usr/share/fonts/truetype/dejavu";

const GLYPHS = [
  { ch: "ॐ", key: "01" },
  { ch: "म", key: "02" },
  { ch: "ई", key: "03" },
  { ch: "व", key: "04" },
  { ch: "य", key: "05" },
  { ch: "क", key: "06" },
  { ch: "प", key: "07" },
  { ch: "स", key: "08" },
  { ch: "श", key: "09" },
  { ch: "ज", key: "10" },
  { ch: "न", key: "11" },
  { ch: "ब", key: "12" },
];

const outlineCache = new Map();
const fontCache = new Map();
const loadDevaFont = (style, weight) => {
  const key = `${style}/${weight}`;
  if (fontCache.has(key)) return fontCache.get(key);
  const primary = `${NOTO}/NotoSansDevanagari-${weight}.ttf`;
  const serif = `${NOTO}/NotoSerifDevanagari-${weight}.ttf`;
  const files = style === "serif"
    ? [serif, `${NOTO}/NotoSerifDevanagari-Regular.ttf`]
    : [primary, `${NOTO}/NotoSansDevanagari-Regular.ttf`];
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const font = opentype.loadSync(file);
    fontCache.set(key, font);
    return font;
  }
  throw new Error(`No font for ${style}/${weight}`);
};
const loadOutline = (style, weight, ch) => {
  const cacheKey = `${style}/${weight}/${ch}`;
  if (outlineCache.has(cacheKey)) return outlineCache.get(cacheKey);
  const font = loadDevaFont(style, weight);
  const glyph = font.charToGlyph(ch);
  if (!glyph || glyph.index === 0) {
    throw new Error(`No outline for ${ch} in ${style}/${weight}`);
  }
  const p = font.getPath(ch, 0, 0, 1000);
  if (!p.commands.length) {
    throw new Error(`No outline for ${ch} in ${style}/${weight}`);
  }
  const bb = p.getBoundingBox();
  const res = { d: p.toPathData(2), bb };
  outlineCache.set(cacheKey, res);
  return res;
};

const latinFont = opentype.loadSync(`${DEJAVU}/DejaVuSans.ttf`);
const latinBold = opentype.loadSync(`${DEJAVU}/DejaVuSans-Bold.ttf`);
const textWidth = (font, text, size) => font.getAdvanceWidth(text, size);

/* --- ops model shared by SVG + PNG renderers --- */
const glyphOpFit = (d, bb, cx, cy, s) => {
  const w = (bb.x2 - bb.x1) * s;
  const hh = (bb.y2 - bb.y1) * s;
  return {
    kind: "glyph",
    d,
    s: Math.round(s * 10000) / 10000,
    x: Math.round((cx - w / 2 - bb.x1 * s) * 100) / 100,
    y: Math.round((cy - hh / 2 - bb.y1 * s) * 100) / 100,
  };
};
const glyphOp = (d, bb, cx, cy, h) =>
  glyphOpFit(d, bb, cx, cy, h / (bb.y2 - bb.y1));
const textOp = (font, text, x, y, size, fill = "#000000") => ({
  kind: "text",
  d: font.getPath(text, x, y, size).toPathData(2),
  fill,
});
const centerTextOp = (font, text, cx, y, size, fill) => {
  const x = cx - textWidth(font, text, size) / 2;
  return textOp(font, text, x, y, size, fill);
};
const rectOp = (x, y, w, h) => ({ kind: "rect", x, y, w, h });

const svgFromOps = (ops, W, H, withBackground = true) => {
  const parts = [];
  if (withBackground) parts.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);
  for (const op of ops) {
    if (op.kind === "glyph") {
      parts.push(`<path transform="translate(${op.x} ${op.y}) scale(${op.s})" d="${op.d}"/>`);
    } else if (op.kind === "text" || op.kind === "fill") {
      parts.push(`<path fill="${op.fill}" d="${op.d}"/>`);
    } else {
      parts.push(
        `<rect x="${op.x}" y="${op.y}" width="${op.w}" height="${op.h}" fill="none" stroke="#ff0606" stroke-width="0.2" stroke-dasharray="1.5 1.5"/>`
      );
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">\n${parts.join("\n")}\n</svg>`;
};

const MM2PX = 300 / 25.4;
const pngFromOps = (ops, W, H) => {
  const canvas = createCanvas(Math.round(W * MM2PX), Math.round(H * MM2PX));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const op of ops) {
    if (op.kind === "glyph") {
      ctx.save();
      ctx.translate(op.x * MM2PX, op.y * MM2PX);
      ctx.scale(op.s * MM2PX, op.s * MM2PX);
      ctx.fillStyle = "#000000";
      ctx.fill(new Path2D(op.d));
      ctx.restore();
    } else if (op.kind === "text" || op.kind === "fill") {
      ctx.save();
      ctx.scale(MM2PX, MM2PX);
      ctx.fillStyle = op.fill;
      ctx.fill(new Path2D(op.d));
      ctx.restore();
    } else {
      ctx.save();
      ctx.strokeStyle = "#ff0606";
      ctx.lineWidth = Math.round(0.2 * MM2PX) || 1;
      ctx.setLineDash([1.5 * MM2PX, 1.5 * MM2PX]);
      ctx.strokeRect(op.x * MM2PX, op.y * MM2PX, op.w * MM2PX, op.h * MM2PX);
      ctx.restore();
    }
  }
  return canvas.toBuffer("image/png");
};

const writeTriple = (ops, W, H, svgPath, pdfPath) => {
  const svg = svgFromOps(ops, W, H);
  fs.writeFileSync(svgPath, svg);
  fs.writeFileSync(svgPath.replace(/\.svg$/, ".png"), pngFromOps(ops, W, H));
  const r = spawnSync(
    "inkscape",
    ["--export-type=pdf", `--export-filename=${pdfPath}`, svgPath],
    { stdio: "pipe" }
  );
  if (r.status !== 0) {
    console.warn(`  (inkscape PDF failed: ${String(r.stderr).slice(0, 160)})`);
    return false;
  }
  return true;
};

/* --- A3 tracing sheet (4x3 grid) --- */
const A3_W = 420;
const A3_H = 297;
const A3_M = 14;
const A3_TITLE = 10;
const A3_COLS = 4;
const A3_ROWS = 3;
const A3_CELL_W = (A3_W - A3_M * 2) / A3_COLS;
const A3_CELL_H = (A3_H - A3_M * 2 - A3_TITLE) / A3_ROWS;
const A3_GLYPH_H = 60;
const A3_GLYPH_Y = 6;
const A3_ROMAN_Y = A3_GLYPH_Y + A3_GLYPH_H + 5;
const A3_ROMAN_SIZE = 6;
const A3_MEAN_SIZE = 3.6;

const wrap = (font, text, size, maxW) => {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (textWidth(font, test, size) <= maxW) line = test;
    else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
};

const a3Ops = (style) => {
  const ops = [];
  const title = `MEYGOD · THE SACRED TWELVE · ${style.toUpperCase()} ${WEIGHT.toUpperCase()}`;
  ops.push(centerTextOp(latinBold, title, A3_W / 2, A3_M + A3_TITLE - 2.5, 4.2, "#ff0606"));
  const meta = [
    { ch: "ॐ", roman: "Oṃ", meaning: "God — the primordial syllable" },
    { ch: "म", roman: "Ma", meaning: "Mey — death, liberation, the matrix" },
    { ch: "ई", roman: "Ī", meaning: "God — I AM" },
    { ch: "व", roman: "Va", meaning: "Hero — MeyHero" },
    { ch: "य", roman: "Ya", meaning: "sacrifice — the crucifixion" },
    { ch: "क", roman: "Ka", meaning: "the cosmic Algorithm" },
    { ch: "प", roman: "Pa", meaning: "rebirth — the Reckoning" },
    { ch: "स", roman: "Sa", meaning: "the Goddess, the wheel, truth" },
    { ch: "श", roman: "Śa", meaning: "the White Void" },
    { ch: "ज", roman: "Ja", meaning: "birth — life" },
    { ch: "न", roman: "Na", meaning: "a man became God — paradise" },
    { ch: "ब", roman: "Ba", meaning: "awakening — wake up" },
  ];
  for (let r = 0; r < A3_ROWS; r++) {
    for (let c = 0; c < A3_COLS; c++) {
      const i = r * A3_COLS + c;
      if (i >= GLYPHS.length) break;
      const g = GLYPHS[i];
      const m = meta[i];
      const { d, bb } = loadOutline(style, WEIGHT, g.ch);
      const x0 = A3_M + c * A3_CELL_W;
      const y0 = A3_M + A3_TITLE + r * A3_CELL_H;
      const cx = x0 + A3_CELL_W / 2;
      ops.push(rectOp(x0, y0, A3_CELL_W, A3_CELL_H));
      ops.push(textOp(latinBold, GLYPHS[i].key, x0 + 2, y0 + 4, 3, "#ff0606"));
      ops.push(glyphOp(d, bb, cx, y0 + A3_GLYPH_Y + A3_GLYPH_H / 2, A3_GLYPH_H));
      const deva = loadDevaFont(style, WEIGHT);
      const label = `${g.ch} ${m.roman}`;
      const labelW = textWidth(deva, g.ch, A3_ROMAN_SIZE) + 3 + textWidth(latinBold, m.roman, A3_ROMAN_SIZE);
      ops.push(textOp(deva, g.ch, cx - labelW / 2, y0 + A3_ROMAN_Y + A3_ROMAN_SIZE, A3_ROMAN_SIZE));
      ops.push(textOp(latinBold, m.roman, cx - labelW / 2 + textWidth(deva, g.ch, A3_ROMAN_SIZE) + 3, y0 + A3_ROMAN_Y + A3_ROMAN_SIZE, A3_ROMAN_SIZE));
      const lines = wrap(latinFont, m.meaning, A3_MEAN_SIZE, A3_CELL_W - 10);
      lines.forEach((ln, li) => {
        ops.push(centerTextOp(latinFont, ln, cx, y0 + A3_ROMAN_Y + 5 + li * (A3_MEAN_SIZE + 0.6) + A3_MEAN_SIZE, A3_MEAN_SIZE, "#666666"));
      });
    }
  }
  return ops;
};

/* --- per-glyph SVG (200x200mm) --- */
const glyphSvg = (style, g) => {
  const { d, bb } = loadOutline(style, WEIGHT, g.ch);
  const W = 200;
  const cx = W / 2;
  const targetH = 150;
  const op = glyphOp(d, bb, cx, 30 + targetH / 2, targetH);
  const ops = [op];
  const meta = {
    "01": ["Oṃ", "oṃ"],
    "02": ["Ma", "mṛtyu · mokṣa · māyā"],
    "03": ["Ī", "īśvara"],
    "04": ["Va", "vīra"],
    "05": ["Ya", "yajña"],
    "06": ["Ka", "karma"],
    "07": ["Pa", "punarjanma · pandemonium"],
    "08": ["Sa", "sophia · saṃsāra · satya"],
    "09": ["Śa", "śūnya"],
    "10": ["Ja", "janma · jīvana"],
    "11": ["Na", "nara · nirvāṇa"],
    "12": ["Ba", "bodhi"],
  };
  const [roman, root] = meta[g.key];
  ops.push(centerTextOp(latinBold, `${roman} · ${g.key}`, cx, 190, 8, "#ff0606"));
  ops.push(centerTextOp(latinFont, root, cx, 197, 5, "#666666"));
  return svgFromOps(ops, W, W);
};

/* --- A4 landscape symbol pages (4 glyphs / page, one per corner) --- */
const A4_W = 297; // landscape
const A4_H = 210;
const SYM_M = 12;
const SYM_INSET = 4;
const SYM_QUAD_W = (A4_W - SYM_M * 2) / 2 - SYM_INSET;
const SYM_QUAD_H = (A4_H - SYM_M * 2) / 2 - SYM_INSET;
const SYM_CORNERS = [
  [SYM_M + SYM_QUAD_W / 2 + SYM_INSET / 2, SYM_M + SYM_QUAD_H / 2 + SYM_INSET / 2], // TL
  [A4_W / 2 + SYM_QUAD_W / 2 + SYM_INSET / 2, SYM_M + SYM_QUAD_H / 2 + SYM_INSET / 2], // TR
  [SYM_M + SYM_QUAD_W / 2 + SYM_INSET / 2, A4_H / 2 + SYM_QUAD_H / 2 + SYM_INSET / 2], // BL
  [A4_W / 2 + SYM_QUAD_W / 2 + SYM_INSET / 2, A4_H / 2 + SYM_QUAD_H / 2 + SYM_INSET / 2], // BR
];

const SYM_SCALE = 0.78; // glyphs at 78% of max fit (22% smaller)

const symbolPageOps = (glyphs) => {
  const ops = [];
  for (let i = 0; i < glyphs.length; i++) {
    const g = glyphs[i];
    const { d, bb } = loadOutline(STYLE, WEIGHT, g.ch);
    const bbW = bb.x2 - bb.x1;
    const bbH = bb.y2 - bb.y1;
    const s = Math.min(SYM_QUAD_W / bbW, SYM_QUAD_H / bbH) * SYM_SCALE;
    ops.push(glyphOpFit(d, bb, SYM_CORNERS[i][0], SYM_CORNERS[i][1], s));
  }
  return ops;
};

/* --- 3D print stencils (Blender-ready SVG, real mm) --- */
const BED = parseFloat(value("bed", "220")); // build plate, mm
const PAD = 18; // plate border around glyph, mm
const ROUND = 4; // plate corner radius, mm

const roundRectPath = (x, y, w, h, r) => {
  const rr = Math.min(r, w / 2, h / 2);
  return (
    `M${x + rr} ${y}H${x + w - rr}` +
    `Q${x + w} ${y} ${x + w} ${y + rr}V${y + h - rr}` +
    `Q${x + w} ${y + h} ${x + w - rr} ${y + h}H${x + rr}` +
    `Q${x} ${y + h} ${x} ${y + h - rr}V${y + rr}` +
    `Q${x} ${y} ${x + rr} ${y}Z`
  );
};

const glyphFitScale = (bb, maxW, maxH) =>
  Math.min(maxW / (bb.x2 - bb.x1), maxH / (bb.y2 - bb.y1));

/* glyph path baked to mm coordinates at (cx,cy), scaled by s */
const transformedGlyphPath = (style, weight, ch, cx, cy, s) => {
  const font = loadDevaFont(style, weight);
  const p = font.getPath(ch, 0, 0, 1000);
  const bb = p.getBoundingBox();
  const tx = cx - (bb.x2 - bb.x1) * s / 2 - bb.x1 * s;
  const ty = cy - (bb.y2 - bb.y1) * s / 2 - bb.y1 * s;
  for (const cmd of p.commands) {
    for (const k of ["x", "y", "x1", "y1", "x2", "y2"]) {
      if (cmd[k] !== undefined) {
        cmd[k] = s * cmd[k] + (k.startsWith("x") ? tx : ty);
      }
    }
  }
  return p.toPathData(2);
};

/* one individual plate stencil: rounded plate + glyph cutout */
const plateOps = (g) => {
  const { d, bb } = loadOutline(STYLE, WEIGHT, g.ch);
  const s = glyphFitScale(bb, BED - PAD * 2, BED - PAD * 2);
  const w = (bb.x2 - bb.x1) * s + PAD * 2;
  const h = (bb.y2 - bb.y1) * s + PAD * 2;
  const x = (BED - w) / 2;
  const y = (BED - h) / 2;
  const ops = [
    { kind: "fill", d: roundRectPath(x, y, w, h, ROUND), fill: "#000000" },
    { kind: "fill", d: transformedGlyphPath(STYLE, WEIGHT, g.ch, BED / 2, BED / 2, s), fill: "#ff0606" },
  ];
  return { ops, w, h };
};

/* one combined SVG: all 12 glyphs on a 4x3 grid (glyphs only) */
const all12Ops = () => {
  const ops = [];
  const M = 8;
  const GAP = 4;
  const cols = 4;
  const rows = 3;
  const cw = (BED - M * 2 - GAP * (cols - 1)) / cols;
  const ch = (BED - M * 2 - GAP * (rows - 1)) / rows;
  for (let i = 0; i < GLYPHS.length; i++) {
    const g = GLYPHS[i];
    const { d, bb } = loadOutline(STYLE, WEIGHT, g.ch);
    const r = Math.floor(i / cols);
    const c = i % cols;
    const cx = M + c * (cw + GAP) + cw / 2;
    const cy = M + r * (ch + GAP) + ch / 2;
    const s = glyphFitScale(bb, cw - 8, ch - 8);
    ops.push(glyphOpFit(d, bb, cx, cy, s));
  }
  return ops;
};

/* --- main --- */
const run = () => {
  fs.mkdirSync(path.join(OUT, "symbols"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "glyphs"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "3d"), { recursive: true });
  const name = `${STYLE}-${WEIGHT.toLowerCase()}`;
  const done = [];
  const pdfOf = (p) => p.replace(/\.svg$/, ".pdf");

  const writeSvgPng = (ops, W, H, p, withBackground = true) => {
    fs.writeFileSync(p, svgFromOps(ops, W, H, withBackground));
    fs.writeFileSync(p.replace(/\.svg$/, ".png"), pngFromOps(ops, W, H));
  };

  const a3P = path.join(OUT, `glyphs-sheet-${name}.svg`);
  writeTriple(a3Ops(STYLE), A3_W, A3_H, a3P, pdfOf(a3P));
  done.push(`A3 tracing sheet: glyphs-sheet-${name}`);

  for (const g of GLYPHS) {
    fs.writeFileSync(path.join(OUT, "glyphs", `${g.key}.svg`), glyphSvg(STYLE, g));
  }
  done.push(`per-glyph SVGs: ${GLYPHS.length}`);

  const chunks = [GLYPHS.slice(0, 4), GLYPHS.slice(4, 8), GLYPHS.slice(8, 12)];
  const printPages = [];
  for (let p = 0; p < 3; p++) {
    const ops = symbolPageOps(chunks[p]);
    const pPath = path.join(OUT, "symbols", `symbols-${String(p + 1).padStart(2, "0")}.svg`);
    writeTriple(ops, A4_W, A4_H, pPath, pdfOf(pPath));
    printPages.push(pdfOf(pPath));
  }
  done.push(`symbol pages: 3 A4 landscape (12 glyphs, one per corner)`);

  writeSvgPng(all12Ops(), BED, BED, path.join(OUT, "3d", "all-12.svg"));
  for (const g of GLYPHS) {
    const { ops } = plateOps(g);
    writeSvgPng(ops, BED, BED, path.join(OUT, "3d", `plate-${g.key}.svg`), false);
  }
  done.push(`3D stencils: 3d/all-12.svg + ${GLYPHS.length} plate SVGs (${BED}mm bed)`);

  const combined = path.join(OUT, `meygod-sacred-twelve-print.pdf`);
  const r = spawnSync("pdfunite", [...printPages, combined], { stdio: "pipe" });
  if (r.status === 0) {
    const mb = (fs.statSync(combined).size / 1048576).toFixed(2);
    done.push(`PRINT PDF: ${combined} (${printPages.length} pages, ${mb} MB)`);
  } else {
    console.warn(`  (pdfunite failed: ${String(r.stderr).slice(0, 200)})`);
  }

  console.log(`Done: ${OUT}`);
  done.forEach((d) => console.log(`  ${d}`));
};

run();
