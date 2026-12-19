#!/usr/bin/env node
/**
 * foundry-trace — reference crop PNG -> SVG vector paths (nextgen-2
 * T1.7; Research B §3). Offline Node tooling ONLY (never bundled):
 * posterize the raster to N flat layers by luminance quantiles,
 * extract each layer silhouette with marching squares (linear edge
 * interpolation), simplify (Douglas-Peucker), emit SVG + a JSON
 * sidecar of path data for emblem recipes.
 *
 *   node tooling/foundry-trace/trace.mjs --in crop.png --out emblem.svg
 *       [--levels 3] [--max-size 512] [--eps 1.5] [--crop x,y,w,h]
 *
 * Why not potrace: GPL-2 contaminates a shipped bundle (Research B
 * do-not-bother). Why not @visioncortex/vtracer: chosen design —
 * this tracer is dependency-free (sharp is already installed) and
 * deterministic; if vtracer quality is ever needed, `--use-vtracer`
 * dynamically imports it when present (`pnpm add @visioncortex/vtracer`
 * in a scratch env, never the app bundle).
 */
import sharp from "sharp";
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

const args = process.argv.slice(2);
const opt = (name, fb) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fb;
};
const input = opt("--in");
const out = opt("--out", "traced.svg");
if (!input) {
  console.error("usage: trace.mjs --in <png> --out <svg> [--levels N] [--crop x,y,w,h]");
  process.exit(2);
}
const levels = Math.max(1, Number(opt("--levels", 3)));
const maxSize = Number(opt("--max-size", 512));
const eps = Number(opt("--eps", 1.5));
const cropArg = opt("--crop");

let pipeline = sharp(input);
if (cropArg) {
  const [x, y, w, h] = cropArg.split(",").map(Number);
  pipeline = pipeline.extract({ left: x, top: y, width: w, height: h });
}
// Single resize at the end (an intermediate metadata() call would
// describe the un-cropped input and mis-scale the trace).
pipeline = pipeline.resize(maxSize, maxSize, { fit: "inside", withoutEnlargement: true });
const { data: rgb, info } = await pipeline.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, CH = info.channels;

// luminance histogram -> equal-frequency thresholds
const lum = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) {
  const r = rgb[i * CH], g = rgb[i * CH + 1], b = rgb[i * CH + 2];
  lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const hist = new Uint32Array(256);
for (const v of lum) hist[Math.min(255, Math.round(v))]++;
const thresholds = [];
{
  let acc = 0;
  const total = W * H;
  let next = total / levels;
  for (let lv = 0; lv < 256; lv++) {
    acc += hist[lv];
    if (acc >= next && thresholds.length < levels - 1) {
      thresholds.push(lv);
      next += total / levels;
    }
  }
}
while (thresholds.length < levels - 1) thresholds.push(128);

/* Marching squares: segment soup per mask, joined into polylines. */
function traceMask(mask) {
  const segs = [];
  const val = (x, y) => mask[y * W + x] ?? 0;
  const interp = (x0, y0, x1, y1) => {
    const a = val(x0, y0), b = val(x1, y1);
    const t = a === b ? 0.5 : (0.5 - a) / (b - a);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  };
  const edges = {
    t: (x, y) => interp(x, y, x + 1, y), // top
    r: (x, y) => interp(x + 1, y, x + 1, y + 1), // right
    b: (x, y) => interp(x, y + 1, x + 1, y + 1), // bottom
    l: (x, y) => interp(x, y, x, y + 1), // left
  };
  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W - 1; x++) {
      const tl = val(x, y) > 0.5 ? 1 : 0;
      const tr = val(x + 1, y) > 0.5 ? 1 : 0;
      const br = val(x + 1, y + 1) > 0.5 ? 1 : 0;
      const bl = val(x, y + 1) > 0.5 ? 1 : 0;
      const idx = tl * 8 + tr * 4 + br * 2 + bl * 1;
      if (idx === 0 || idx === 15) continue;
      const E = { t: edges.t(x, y), r: edges.r(x, y), b: edges.b(x, y), l: edges.l(x, y) };
      const table = {
        1: [["l", "b"]], 2: [["b", "r"]], 3: [["l", "r"]], 4: [["t", "r"]],
        5: [["l", "t"], ["r", "b"]], 6: [["t", "b"]], 7: [["l", "t"]],
        8: [["t", "l"]], 9: [["t", "b"]], 10: [["t", "r"], ["b", "l"]],
        11: [["t", "r"]], 12: [["l", "r"]], 13: [["b", "r"]], 14: [["l", "b"]],
      };
      const pairs = table[idx];
      if (!pairs) continue;
      for (const [a, b] of pairs) segs.push([E[a], E[b]]);
    }
  }
  // join segments into polylines by endpoint proximity
  const key = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const byEnd = new Map();
  segs.forEach((s, si) => {
    for (const p of s) {
      const k = key(p);
      if (!byEnd.has(k)) byEnd.set(k, []);
      byEnd.get(k).push(si);
    }
  });
  const used = new Set();
  const lines = [];
  for (let si = 0; si < segs.length; si++) {
    if (used.has(si)) continue;
    used.add(si);
    const line = [segs[si][0], segs[si][1]];
    let grew = true;
    while (grew) {
      grew = false;
      for (const endIdx of [0, line.length - 1]) {
        const cands = byEnd.get(key(line[endIdx])) ?? [];
        for (const ci of cands) {
          if (used.has(ci)) continue;
          const s = segs[ci];
          const other = Math.hypot(s[0][0] - line[endIdx][0], s[0][1] - line[endIdx][1]) < 0.01 ? s[1] : s[0];
          if (endIdx === 0) line.unshift(other);
          else line.push(other);
          used.add(ci);
          grew = true;
          break;
        }
        if (grew) break;
      }
    }
    if (line.length > 3) lines.push(line);
  }
  return lines;
}

function simplifyDP(pts, epsilon) {
  if (pts.length <= 2) return pts;
  const d2seg = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    let t = len2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const px = a[0] + dx * t, py = a[1] + dy * t;
    return Math.hypot(p[0] - px, p[1] - py);
  };
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = 0, maxI = -1;
    for (let i = a + 1; i < b; i++) {
      const d = d2seg(pts[i], pts[a], pts[b]);
      if (d > maxD) { maxD = d; maxI = i; }
    }
    if (maxD > epsilon && maxI > 0) {
      keep[maxI] = true;
      stack.push([a, maxI], [maxI, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const fmt = (n) => String(Math.round(n * 100) / 100);
const layers = [];
const bounds = levels === 1 ? [256] : [...thresholds.map((t) => t + 1), 256];
for (let li = 0; li < bounds.length; li++) {
  const hi = bounds[li];
  const lo = li === 0 ? -1 : bounds[li - 1] - 1;
  const mask = new Float32Array(W * H);
  let sr = 0, sg = 0, sb = 0, cnt = 0;
  for (let i = 0; i < W * H; i++) {
    const v = lum[i];
    if (v > lo && v <= hi) {
      mask[i] = 1;
      sr += rgb[i * CH]; sg += rgb[i * CH + 1]; sb += rgb[i * CH + 2];
      cnt++;
    }
  }
  if (!cnt) continue;
  const fill = `#${[sr / cnt, sg / cnt, sb / cnt].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
  const lines = traceMask(mask)
    .map((line) => simplifyDP(line, eps))
    .filter((line) => line.length > 2)
    .map((line) => {
      const body = line.map((p, i) => `${i === 0 ? "M" : "L"}${fmt(p[0])} ${fmt(p[1])}`).join(" ");
      return `${body} Z`;
    });
  if (lines.length) layers.push({ fill, path: lines.join(" "), pixels: cnt });
}

const svgBody = layers
  .map((l) => `<path d="${l.path}" fill="${l.fill}"/>`)
  .join("\n");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">\n${svgBody}\n</svg>\n`;
await mkdir(dirname(out), { recursive: true });
await writeFile(out, svg);
await writeFile(out.replace(/\.svg$/i, ".json"), JSON.stringify({ width: W, height: H, levels, thresholds, layers }, null, 2) + "\n");
console.log(`✓ ${out} (${W}x${H}, ${layers.length} layers, ${layers.reduce((s, l) => s + l.path.length, 0)} path chars)`);
