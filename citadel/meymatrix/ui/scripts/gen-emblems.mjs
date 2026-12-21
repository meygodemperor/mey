/** Generate emblem geometry from the vendored uni SVGs.
 *
 * Reads meymatrix/ui/assets/uni/*.svg (self-contained; never the abyss
 * working set) and emits geometry-only modules — no colors. Accents live
 * hand-authored in src/elements.ts.
 *
 *   src/emblems/eye.ts          — the shared master eye + pupil (asserted
 *                                 identical across all sources)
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
  "meyagency.svg": "fire",
  "meyfoundry.svg": "earth",
  "meyhero.svg": "water",
  "meysanctuary.svg": "air",
  "meyavatar.svg": "sun",
  "meyvanguard.svg": "abyss",
  "meyempire.svg": "sky",
  "meymatrix.svg": "shadow",
  "meyresurgence.svg": "cross",
  "meypower.svg": "lightning",
  "meygalaxy.svg": "tree",
  "meysingularity.svg": "wheel",
  "meyklipperkiller.svg": "style",
  "meygateway.svg": "way",
  "meybit.svg": "exchange",
};

const TIGHT_MARGIN = 0.02;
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

function pathAttrs(svg) {
  return [...svg.matchAll(/<path\b([^>]*)>/g)].map((m) => m[1]);
}

function attr(a, name) {
  const m = a.match(new RegExp(`\\b${name}="([^"]*)"`));
  return m?.[1];
}

function pathD(svg, id) {
  const a = pathAttrs(svg).find((attrs) => attr(attrs, "id") === id);
  const d = a ? attr(a, "d") : undefined;
  if (!d) throw new Error(`no #${id} in source`);
  return d;
}

function hasPath(svg, id) {
  return pathAttrs(svg).some((attrs) => attr(attrs, "id") === id);
}

/** Optional named sub-parts of the surround (`<path id="shape-<name>">`).
 * A source that splits its surround into coloured pieces (e.g. KlipperKiller's
 * scissors + comb) declares them here; everyone else carries just `#shape`. */
function pathDParts(svg) {
  return pathAttrs(svg)
    .map((attrs) => ({ id: attr(attrs, "id"), d: attr(attrs, "d") }))
    .filter((p) => p.id?.startsWith("shape-") && p.d)
    .map((p) => ({ name: p.id.slice("shape-".length), d: p.d }));
}

/** The visible surround path. Newer Inkscape exports use `id="path1"` (and
 * sometimes a hidden duplicate) instead of `id="shape"`, so fall back to every
 * visible non-eye path. Hidden duplicates must never contribute geometry. */
function surroundD(svg) {
  if (hasPath(svg, "shape")) return pathD(svg, "shape");
  const parts = pathDParts(svg);
  if (parts.length) return parts.map((p) => p.d).join(" ");
  const visible = pathAttrs(svg).filter((attrs) => {
    const id = attr(attrs, "id") ?? "";
    if (id === "eye" || id === "pupil") return false;
    const style = attr(attrs, "style") ?? "";
    return !/display\s*:\s*none/.test(style) && Boolean(attr(attrs, "d"));
  });
  const d = visible.map((attrs) => attr(attrs, "d")).join(" ");
  if (!d) throw new Error("no visible surround path in source");
  return d;
}

const eyeDs = new Set(), pupils = new Set(), viewBoxes = new Set();
const shapes = {};
for (const [file, element] of Object.entries(FILE_ELEMENT)) {
  const svg = readFileSync(join(assets, file), "utf8");
  const vb = svg.match(/<svg\b[^>]*\bviewBox="([^"]+)"/)?.[1];
  if (vb) viewBoxes.add(vb);
  const parts = pathDParts(svg);
  const shapeD = surroundD(svg);
  const eyeD = pathD(svg, "eye");
  const pm = svg.match(/<circle[^>]*id="pupil"[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"/) ??
             svg.match(/<circle[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"[^>]*id="pupil"/);
  if (!pm) throw new Error(`no #pupil in ${file}`);
  eyeDs.add(eyeD);
  const pupil = [pm[1], pm[2], pm[3]].map((v) => Number(Number(v).toFixed(3)).toString());
  pupils.add(pupil.join(","));
  shapes[element] = { shapeD, pupil, parts };
}
if (eyeDs.size !== 1) throw new Error(`master eye differs across sources (${eyeDs.size} variants)`);
if (pupils.size !== 1) throw new Error(`pupil differs across sources (${pupils.size} variants)`);
if (viewBoxes.size !== 1) throw new Error(`sources disagree on the shared viewBox (${viewBoxes.size} variants)`);
const [EYE_D] = [...eyeDs];
const [pcx, pcy, pr] = [...pupils][0].split(",");
const [SHARED_VB] = [...viewBoxes];

writeFileSync(join(outDir, "eye.ts"),
`/** Shared master eye + pupil — generated from assets/uni, do not edit.
 * Asserted byte-identical across all sources at generation time. */
export const EYE_D = ${JSON.stringify(EYE_D)} as const;
export const PUPIL = { cx: ${Number(pcx)}, cy: ${Number(pcy)}, r: ${Number(pr)} } as const;
`);

const collected = {};
for (const [element, { shapeD, parts }] of Object.entries(shapes)) {
  const pts = [...flatten(parseD(shapeD)), ...flatten(parseD(EYE_D))];
  const [x0, y0, x1, y1] = bbox(pts);
  // Tight box — this element's own asymmetric bbox (shape + eye), lightly
  // padded. The hero/standalone crop so a small surround never carries the
  // maximum canvas' empty margin.
  const tpad = Math.max(x1 - x0, y1 - y0) * TIGHT_MARGIN;
  const tightBox = [x0 - tpad, y0 - tpad, x1 - x0 + 2 * tpad, y1 - y0 + 2 * tpad]
    .map((v) => Number(v.toFixed(TIGHT_PAD_DIGITS)))
    .join(" ");
  collected[element] = { shapeD, tightBox, parts };
  console.log(`${element}: tight=${tightBox}${parts.length ? ` parts=${parts.map((p) => p.name).join("+")}` : ""}`);
}
console.log(`shared viewBox (source): ${SHARED_VB}`);
for (const [element, { shapeD, tightBox, parts }] of Object.entries(collected)) {
  const partsTs = parts.length
    ? `/** Named surround sub-parts (id="shape-<name>" in the source). */
export const PARTS = [
${parts.map((p) => `  { name: ${JSON.stringify(p.name)}, d: ${JSON.stringify(p.d)} },`).join("\n")}
] as const;
`
    : "";
  writeFileSync(join(outDir, `${element}.ts`),
`/** ${element} emblem surround — generated from assets/uni, do not edit.
 * Geometry only; the accent lives hand-authored in src/elements.ts. */
export const SHAPE_D = ${JSON.stringify(shapeD)} as const;
export const VIEW_BOX = ${JSON.stringify(SHARED_VB)} as const;
export const TIGHT_VIEW_BOX = ${JSON.stringify(tightBox)} as const;
${partsTs}`);
}
console.log(`gen:emblems done — eye + ${Object.keys(collected).length} surrounds`);
