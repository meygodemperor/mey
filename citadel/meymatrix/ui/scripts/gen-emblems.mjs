/** Generate emblem geometry from the vendored uni SVGs.
 *
 * Reads meymatrix/ui/assets/uni/*.svg (self-contained; never the abyss
 * working set) and emits geometry-only modules — no colors. Accents live
 * hand-authored in src/elements.ts.
 *
 *   src/emblems/eye.ts          — the shared master eye + pupil (asserted
 *                                 identical across all 12 sources)
 *   src/emblems/<element>.ts    — SHAPE_D + tight origin-centered VIEW_BOX
 *
 * Run: pnpm --filter @meymatrix/ui gen:emblems
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assets = join(root, "assets", "uni");
const outDir = join(root, "src", "emblems");
mkdirSync(outDir, { recursive: true });

const FILE_ELEMENT = {
  "meycult.svg": "fire",
  "meyfoundry.svg": "earth",
  "meyhero.svg": "water",
  "meybuddy.svg": "air",
  "meygod.svg": "sun",
  "meyvanguard.svg": "abyss",
  "meyempire.svg": "sky",
  "meymatrix.svg": "shadow",
  "meycrucifix.svg": "cross",
  "meypower.svg": "lightning",
  "meyfig.svg": "tree",
  "meysingularity.svg": "wheel",
};

const MARGIN = 0.05;
const TIGHT_PAD_DIGITS = 3;

const TOKEN = /[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
const NARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7, Z: 0 };

function parseD(dd) {
  const toks = (dd.match(TOKEN) ?? []).filter((t) => t !== "");
  const out = [];
  let cur = null, i = 0;
  while (i < toks.length) {
    const t = toks[i];
    if (t.length === 1 && /[A-Za-z]/.test(t) && t.toUpperCase() in NARGS && t !== "e" && t !== "E") {
      cur = t; i++;
      if (cur.toUpperCase() === "Z") { out.push(["Z", []]); cur = null; }
      continue;
    }
    if (!cur) throw new Error(`stray token ${t} in ${dd.slice(0, 60)}`);
    const n = NARGS[cur.toUpperCase()];
    out.push([cur, toks.slice(i, i + n).map(Number)]); i += n;
    if (cur === "M") cur = "L";
    else if (cur === "m") cur = "l";
  }
  return out;
}

/** Flatten to points (absolute). Arcs: coarse endpoint samples + radii pad (safe overestimate for viewBox use). */
function flatten(cmds) {
  const pts = [];
  let p = [0, 0], start = [0, 0];
  const push = (q) => pts.push(q);
  for (const [cmd, a] of cmds) {
    const rel = cmd !== cmd.toUpperCase(), C = cmd.toUpperCase();
    const abs2 = (x, y) => (rel ? [x + p[0], y + p[1]] : [x, y]);
    if (C === "M") { p = abs2(a[0], a[1]); start = p; push(p); }
    else if (C === "L") { p = abs2(a[0], a[1]); push(p); }
    else if (C === "H") { p = rel ? [a[0] + p[0], p[1]] : [a[0], p[1]]; push(p); }
    else if (C === "V") { p = rel ? [p[0], a[0] + p[1]] : [p[0], a[0]]; push(p); }
    else if (C === "C") {
      const p0 = p, p1 = abs2(a[0], a[1]), p2 = abs2(a[2], a[3]), p3 = abs2(a[4], a[5]);
      for (let k = 1; k <= 24; k++) {
        const t = k / 24, mt = 1 - t;
        push([mt**3*p0[0]+3*mt*mt*t*p1[0]+3*mt*t*t*p2[0]+t**3*p3[0],
              mt**3*p0[1]+3*mt*mt*t*p1[1]+3*mt*t*t*p2[1]+t**3*p3[1]]);
      }
      p = p3;
    } else if (C === "Q") {
      const p0 = p, p1 = abs2(a[0], a[1]), p2 = abs2(a[2], a[3]);
      for (let k = 1; k <= 16; k++) {
        const t = k / 16, mt = 1 - t;
        push([mt*mt*p0[0]+2*mt*t*p1[0]+t*t*p2[0], mt*mt*p0[1]+2*mt*t*p1[1]+t*t*p2[1]]);
      }
      p = p2;
    } else if (C === "A") {
      const p1 = rel ? [a[5] + p[0], a[6] + p[1]] : [a[5], a[6]];
      for (let k = 1; k <= 8; k++) push([p[0]+(p1[0]-p[0])*k/8, p[1]+(p1[1]-p[1])*k/8]);
      push([Math.min(p[0], p1[0]) - a[0], Math.min(p[1], p1[1]) - a[1]]);
      push([Math.max(p[0], p1[0]) + a[0], Math.max(p[1], p1[1]) + a[1]]);
      p = p1;
    } else if (C === "Z") { p = start; push(p); }
  }
  return pts;
}

function bbox(pts) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function pathD(svg, id) {
  const m = svg.match(new RegExp(`<path[^>]*id="${id}"[^>]*d="([^"]+)"`)) ??
            svg.match(new RegExp(`<path[^>]*d="([^"]+)"[^>]*id="${id}"`));
  if (!m) throw new Error(`no #${id} in source`);
  return m[1];
}

const eyeDs = new Set(), pupils = new Set();
const shapes = {};
for (const [file, element] of Object.entries(FILE_ELEMENT)) {
  const svg = readFileSync(join(assets, file), "utf8");
  const shapeD = pathD(svg, "shape");
  const eyeD = pathD(svg, "eye");
  const pm = svg.match(/<circle[^>]*id="pupil"[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"/) ??
             svg.match(/<circle[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"[^>]*id="pupil"/);
  if (!pm) throw new Error(`no #pupil in ${file}`);
  eyeDs.add(eyeD);
  pupils.add(`${pm[1]},${pm[2]},${pm[3]}`);
  shapes[element] = { shapeD, pupil: [pm[1], pm[2], pm[3]] };
}
if (eyeDs.size !== 1) throw new Error(`master eye differs across sources (${eyeDs.size} variants)`);
if (pupils.size !== 1) throw new Error(`pupil differs across sources (${pupils.size} variants)`);
const [EYE_D] = [...eyeDs];
const [pcx, pcy, pr] = [...pupils][0].split(",");

writeFileSync(join(outDir, "eye.ts"),
`/** Shared master eye + pupil — generated from assets/uni, do not edit.
 * Asserted byte-identical across all twelve sources at generation time. */
export const EYE_D = ${JSON.stringify(EYE_D)} as const;
export const PUPIL = { cx: ${Number(pcx)}, cy: ${Number(pcy)}, r: ${Number(pr)} } as const;
`);

let Hx = 0, Hy = 0;
const collected = {};
for (const [element, { shapeD }] of Object.entries(shapes)) {
  const pts = [...flatten(parseD(shapeD)), ...flatten(parseD(EYE_D))];
  const [x0, y0, x1, y1] = bbox(pts);
  const hx = Math.max(Math.abs(x0), Math.abs(x1));
  const hy = Math.max(Math.abs(y0), Math.abs(y1));
  // One shared canvas for all twelve: the maximum half-extents, symmetric
  // about the pupil-center origin — every eye renders at the same size in
  // the same frame; only the surround changes.
  Hx = Math.max(Hx, hx);
  Hy = Math.max(Hy, hy);
  collected[element] = shapeD;
  console.log(`${element}: half-extents hx=${hx.toFixed(2)} hy=${hy.toFixed(2)}`);
}
const pad = Math.max(2 * Hx, 2 * Hy) * MARGIN;
const SHARED_VB = [-(Hx + pad), -(Hy + pad), 2 * (Hx + pad), 2 * (Hy + pad)]
  .map((v) => Number(v.toFixed(TIGHT_PAD_DIGITS)))
  .join(" ");
console.log(`shared viewBox: ${SHARED_VB}`);
for (const [element, shapeD] of Object.entries(collected)) {
  writeFileSync(join(outDir, `${element}.ts`),
`/** ${element} emblem surround — generated from assets/uni, do not edit.
 * Geometry only; the accent lives hand-authored in src/elements.ts. */
export const SHAPE_D = ${JSON.stringify(shapeD)} as const;
export const VIEW_BOX = ${JSON.stringify(SHARED_VB)} as const;
`);
}
console.log("gen:emblems done — eye + 12 surrounds");
