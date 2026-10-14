/** Generate glyph geometry from the hand-drawn working canvas.
 *
 * Reads /mey/abyss/glyphs.svg (the Inkscape base canvas: 12 em-square
 * cells, 1000 UPM, baseline y=800, cap y=200) and emits stroked path data —
 * cell-local coords, absolute commands, one string per element. Reads
 * <path> as well as shape elements (<circle>/<ellipse>/<rect>/<line>/
 * <polyline>/<polygon>), applying each element's own transform; the
 * group's cell placement is never applied. Undrawn cells emit "".
 *
 *   src/glyphs/paths.ts   — GLYPH_VIEW_BOX, GLYPH_STROKE, GLYPHS
 *
 * Run: pnpm --filter @meymatrix/ui gen:glyphs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// The canvas lives outside the citadel workspace, next to the other
// large-format working files.
const canvas = join(root, "..", "..", "..", "abyss", "glyphs.svg");
const outDir = join(root, "src", "glyphs");
mkdirSync(outDir, { recursive: true });

const ELEMENTS = [
  "fire", "earth", "water", "air", "sun", "abyss",
  "sky", "shadow", "cross", "lightning", "tree", "wheel",
];

/** Landed glyphs — reviewed and approved for the set. In-progress
 * sketches and stray marks in other cells stay out until they land;
 * add the element here when its drawing is final. */
const DRAWN = ["fire", "earth", "water", "air", "sun",
  "abyss", "shadow", "cross", "lightning", "tree", "sky", "wheel"];

const TOKEN = /[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
const NARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const KAPPA = 0.5522847498; // circle → cubic control offset

const num = (v) => {
  const s = Number(v.toFixed(3)).toString();
  return s === "-0" ? "0" : s;
};

/** Parse an SVG transform list into [a,b,c,d,e,f]:
 * x' = a*x + c*y + e, y' = b*x + d*y + f. */
function parseTransform(str) {
  let m = [1, 0, 0, 1, 0, 0];
  if (!str) return m;
  const mul = (n) => {
    const [a1, b1, c1, d1, e1, f1] = m;
    const [a2, b2, c2, d2, e2, f2] = n;
    m = [a1 * a2 + c1 * b2, b1 * a2 + d1 * b2,
         a1 * c2 + c1 * d2, b1 * c2 + d1 * d2,
         a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1];
  };
  for (const [, fn, args] of str.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const v = args.split(/[\s,]+/).filter(Boolean).map(Number);
    if (fn === "translate") mul([1, 0, 0, 1, v[0] ?? 0, v[1] ?? 0]);
    else if (fn === "scale") mul([v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else if (fn === "rotate") {
      const r = ((v[0] ?? 0) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
      if (v.length > 2) {
        mul([1, 0, 0, 1, v[1], v[2]]); mul([c, s, -s, c, 0, 0]); mul([1, 0, 0, 1, -v[1], -v[2]]);
      } else mul([c, s, -s, c, 0, 0]);
    } else if (fn === "skewX") { const t = Math.tan((v[0] * Math.PI) / 180); mul([1, 0, t, 1, 0, 0]); }
    else if (fn === "skewY") { const t = Math.tan((v[0] * Math.PI) / 180); mul([1, t, 0, 1, 0, 0]); }
    else if (fn === "matrix" && v.length === 6) mul(v);
    else throw new Error(`unsupported transform ${fn}`);
  }
  return m;
}

const pt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** Path data → absolute M/L/C/Q/A/Z ops (element coords, unshifted). */
function absolutize(dd) {
  const toks = (dd.match(TOKEN) ?? []).filter((t) => t !== "");
  const ops = [];
  let cmd = null, i = 0;
  let p = [0, 0], start = [0, 0], prevC = null, prevQ = null, started = false;
  const abs2 = (x, y, rel) => (rel ? [x + p[0], y + p[1]] : [x, y]);
  while (i < toks.length) {
    const t = toks[i];
    if (t.length === 1 && /[A-Za-z]/.test(t) && t.toUpperCase() in NARGS && t !== "e" && t !== "E") {
      cmd = t; i++;
      if (cmd.toUpperCase() === "Z") {
        ops.push(["Z", []]); p = [...start]; prevC = prevQ = null; cmd = null;
      }
      continue;
    }
    if (!cmd) throw new Error(`stray token ${t} in ${dd.slice(0, 80)}`);
    const rel = cmd !== cmd.toUpperCase(), C = cmd.toUpperCase();
    const n = NARGS[C], a = toks.slice(i, i + n).map(Number);
    if (a.length < n || a.some(Number.isNaN)) throw new Error(`short args in ${dd.slice(0, 80)}`);
    i += n;
    if (C === "M") {
      // A leading relative m counts as absolute (SVG spec).
      p = rel && started ? [a[0] + p[0], a[1] + p[1]] : [a[0], a[1]];
      start = [...p];
      ops.push(["M", p]); prevC = prevQ = null; started = true;
      cmd = rel ? "l" : "L";
    } else if (C === "L") {
      p = abs2(a[0], a[1], rel); ops.push(["L", p]); prevC = prevQ = null;
    } else if (C === "H") {
      p = rel ? [a[0] + p[0], p[1]] : [a[0], p[1]];
      ops.push(["L", [...p]]); prevC = prevQ = null;
    } else if (C === "V") {
      p = rel ? [p[0], a[0] + p[1]] : [p[0], a[0]];
      ops.push(["L", [...p]]); prevC = prevQ = null;
    } else if (C === "C") {
      const p1 = abs2(a[0], a[1], rel), p2 = abs2(a[2], a[3], rel), p3 = abs2(a[4], a[5], rel);
      ops.push(["C", [...p1, ...p2, ...p3]]); p = p3; prevC = p2; prevQ = null;
    } else if (C === "S") {
      const p1 = prevC ? [2 * p[0] - prevC[0], 2 * p[1] - prevC[1]] : [...p];
      const p2 = abs2(a[0], a[1], rel), p3 = abs2(a[2], a[3], rel);
      ops.push(["C", [...p1, ...p2, ...p3]]); p = p3; prevC = p2; prevQ = null;
    } else if (C === "Q") {
      const p1 = abs2(a[0], a[1], rel), p2 = abs2(a[2], a[3], rel);
      ops.push(["Q", [...p1, ...p2]]); p = p2; prevQ = p1; prevC = null;
    } else if (C === "T") {
      const p1 = prevQ ? [2 * p[0] - prevQ[0], 2 * p[1] - prevQ[1]] : [...p];
      const p2 = abs2(a[0], a[1], rel);
      ops.push(["Q", [...p1, ...p2]]); p = p2; prevQ = p1; prevC = null;
    } else if (C === "A") {
      const end = rel ? [a[5] + p[0], a[6] + p[1]] : [a[5], a[6]];
      ops.push(["A", [a[0], a[1], a[2], a[3], a[4], ...end]]);
      p = end; prevC = prevQ = null;
    }
  }
  return ops;
}

const attr = (attrs, name, fallback = 0) => {
  const m = attrs.match(new RegExp(`${name}="([^"]+)"`));
  return m ? Number(m[1]) : fallback;
};

/** Shape element → absolute ops (element coords, unshifted). */
function shapeOps(tag, attrs) {
  if (tag === "circle" || tag === "ellipse") {
    const cx = attr(attrs, "cx"), cy = attr(attrs, "cy");
    const rx = tag === "circle" ? attr(attrs, "r") : attr(attrs, "rx");
    const ry = tag === "circle" ? attr(attrs, "r") : attr(attrs, "ry");
    const kx = rx * KAPPA, ky = ry * KAPPA;
    return [
      ["M", [cx - rx, cy]],
      ["C", [cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry]],
      ["C", [cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy]],
      ["C", [cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry]],
      ["C", [cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy]],
      ["Z", []],
    ];
  }
  if (tag === "rect") {
    const x = attr(attrs, "x"), y = attr(attrs, "y");
    const w = attr(attrs, "width"), h = attr(attrs, "height");
    if (attr(attrs, "rx") || attr(attrs, "ry")) throw new Error("rounded rect unsupported");
    return [["M", [x, y]], ["L", [x + w, y]], ["L", [x + w, y + h]], ["L", [x, y + h]], ["Z", []]];
  }
  if (tag === "line") {
    return [["M", [attr(attrs, "x1"), attr(attrs, "y1")]], ["L", [attr(attrs, "x2"), attr(attrs, "y2")]]];
  }
  if (tag === "polyline" || tag === "polygon") {
    const m = attrs.match(/points="([^"]+)"/);
    const nums = (m?.[1] ?? "").split(/[\s,]+/).filter(Boolean).map(Number);
    const ops = [];
    for (let k = 0; k + 1 < nums.length; k += 2) ops.push([k === 0 ? "M" : "L", [nums[k], nums[k + 1]]]);
    if (tag === "polygon") ops.push(["Z", []]);
    return ops;
  }
  throw new Error(`unsupported shape ${tag}`);
}

/** Apply a matrix to ops. Arcs keep radii/rotation exact under
 * translate + uniform scale; anything fancier warns. */
function applyMatrix(ops, m) {
  const [a, b, c, d] = m;
  const sx = Math.hypot(a, b), sy = Math.hypot(c, d);
  if (Math.abs(sx - sy) > 1e-6 || Math.abs(a * d - b * c) < 1e-9) {
    console.warn("  (non-uniform transform — arc radii approximate)");
  }
  return ops.map(([cmd, v]) => {
    if (cmd === "Z") return ["Z", []];
    if (cmd === "A") {
      const [rx, ry, rot, laf, sf, x, y] = v;
      const [nx, ny] = pt(m, x, y);
      const deg = (Math.atan2(b, a) * 180) / Math.PI;
      return ["A", [rx * sx, ry * sy, rot + deg, laf, sf, nx, ny]];
    }
    const out = [];
    for (let k = 0; k < v.length; k += 2) out.push(...pt(m, v[k], v[k + 1]));
    return [cmd, out];
  });
}

const serialize = (ops) =>
  ops.map(([c, v]) => (c === "Z" ? "Z" : `${c}${v.map(num).join(" ")}`)).join(" ");

const svg = readFileSync(canvas, "utf8");
const glyphs = {};
for (const element of ELEMENTS) {
  const gm = svg.match(new RegExp(`id="glyph-${element}"[\\s\\S]*?</g>`));
  if (!gm) throw new Error(`no #glyph-${element} in ${canvas}`);
  const ds = [];
  const shapeRe = /<(path|circle|ellipse|rect|line|polyline|polygon)\b([^>]*?)(?:\/>|>\s*<\/\w+>)/gs;
  for (const sm of gm[0].matchAll(shapeRe)) {
    const [tag, attrs] = [sm[1], sm[2]];
    let ops;
    if (tag === "path") {
      const dm = attrs.match(/\bd="([^"]+)"/);
      if (!dm || !dm[1].trim()) continue;
      ops = absolutize(dm[1]);
    } else {
      ops = shapeOps(tag, attrs);
    }
    const tm = attrs.match(/transform="([^"]+)"/);
    ds.push(serialize(applyMatrix(ops, parseTransform(tm?.[1]))));
  }
  glyphs[element] = ds.join(" ");
  const landed = DRAWN.includes(element) ? "landed" : ds.length > 0 ? "sketch — skipped" : "empty";
  console.log(`${element}: ${ds.length} shape(s) (${landed})`);
}

const body = ELEMENTS.map((e) =>
  DRAWN.includes(e) && glyphs[e]
    ? `  ${e}: ${JSON.stringify(glyphs[e])},`
    : `  ${e}: "", // TODO: draw in /mey/abyss/glyphs.svg, land in DRAWN above, re-run gen:glyphs`,
).join("\n");

writeFileSync(join(outDir, "paths.ts"),
`/** Hand-drawn glyph paths — generated from /mey/abyss/glyphs.svg, do not edit.
 * Local coords: em square 0..1000, baseline y=800, cap y=200.
 * Rendered as GLYPH_STROKE-unit strokes (fill none, round caps/joins).
 * Empty strings are undrawn — they fill in as each glyph lands. */
import type { MeyElement } from "../elements";

/** Shared glyph viewBox — the 1000-UPM em square. */
export const GLYPH_VIEW_BOX = "0 0 1000 1000" as const;

/** Stroke weight the glyphs were drawn at, in viewBox units. */
export const GLYPH_STROKE = 60;

export const GLYPHS: Record<MeyElement, string> = {
${body}
};

export function glyphSpec(element: MeyElement): string {
  return GLYPHS[element];
}

export function isGlyphDrawn(element: MeyElement): boolean {
  return GLYPHS[element] !== "";
}
`);
console.log("gen:glyphs done — src/glyphs/paths.ts");
