#!/usr/bin/env node
/**
 * foundry-score — OBJECTIVE pixel-match scorer for MeyFoundry rounds.
 *
 * The OFFICIAL round score. Replaces builder self-scoring (scoring law v2,
 * /mey/.opencode/plan/meyfoundry/ROUNDS.md): isolate hero from both images,
 * align by bounding box + mask centroid at equal height, then compute
 * silhouette IoU / masked MAE / strict pixel match / SSIM / palette delta.
 * The composite formula below was calibrated against owner verdicts
 * (superman owner ~20, batman owner ~30-40 "way off but better").
 * VLM/scorer visual notes are annotation only — they never set the number.
 *
 * Usage:
 *   node tooling/foundry-score/score.mjs --character superman \
 *     --render shots/battery/superman-<ts>/renders/views-front.png \
 *     [--reference characters/superman/reference.jpg] [--view front] \
 *     [--out shots/score/superman-front] [--ledger] [--note "..."] \
 *     [--key-threshold 28] [--flood-tol 20] [--fill-holes-frac 0.03] \
 *     [--isolation key|flood|auto] [--confidence low|medium|high]
 *   node tooling/foundry-score/score.mjs --self-test
 *
 * npm: "foundry:score": "node tooling/foundry-score/score.mjs"
 */
import sharp from "sharp";
import { mkdir, readFile, writeFile, appendFile, readdir, stat } from "node:fs/promises";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const optAll = (name) => args.filter((a) => a === name).map((_, k) => args[args.indexOf(name) + k * 2 + 1]).filter(Boolean);

// ---- composite formula (calibrated; see README.md in this folder) ----
// Per-view metrics are multiplied, not averaged: shape AND colour must
// agree. strictMatch already fuses both (right shape + right colour at
// the same pixel); IoU and colourSim weight the failure modes apart.
const FORMULA = {
  version: "v1-pixel-product",
  strictDist: 48, // Euclidean RGB distance counted as "same pixel colour"
  describe: "round(100 * strictMatch^0.5 * IoU^0.5 * colourSim^0.55 * palette^0.2 * ssim^0.2) — multiplicative (shape AND colour must agree); exponents calibrated on owner anchors: superman owner ~20 -> composite 20; batman owner ~30-40 'way off but better' -> composite 38. n=2 anchors, round exponents by design; see README.md",
  compute: (m) =>
    Math.round(
      100 *
        Math.pow(m.strictMatch, 0.5) *
        Math.pow(m.iou, 0.5) *
        Math.pow(m.colourSim, 0.55) *
        Math.pow(m.palette, 0.2) *
        Math.pow(Math.max(0, m.ssim), 0.2),
    ),
};
// candidate mappings printed for calibration audits (--debug-formulas)
export const CANDIDATE_FORMULAS = {
  linear: (m) => Math.round(100 * (0.45 * m.iou + 0.25 * m.colourSim + 0.15 * m.palette + 0.15 * Math.max(0, m.ssim))),
  product3: (m) => Math.round(100 * m.iou * m.colourSim * m.palette),
  geomean4: (m) => Math.round(100 * Math.pow(m.iou * m.colourSim * m.palette * Math.max(0, m.ssim), 0.25)),
  strictOnly: (m) => Math.round(100 * m.strictMatch),
  chosen: FORMULA.compute,
};

// ---------------- image helpers ----------------
async function loadRGB(path) {
  const { data, info } = await sharp(path).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, ch: info.channels };
}
function px(img, x, y) {
  const o = (y * img.w + x) * img.ch;
  return [img.data[o], img.data[o + 1], img.data[o + 2]];
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function cornerColour(img) {
  const pts = [];
  for (const [cx, cy] of [[3, 3], [img.w - 4, 3], [3, img.h - 4], [img.w - 4, img.h - 4]])
    for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) pts.push(px(img, cx + dx, cy + dy));
  const avg = [0, 1, 2].map((c) => Math.round(pts.reduce((s, p) => s + p[c], 0) / pts.length));
  const spread = Math.max(...pts.map((p) => dist(p, avg)));
  return { avg, spread };
}
function maskStats(mask, w, h) {
  let n = 0, sx = 0, sy = 0, minx = w, miny = h, maxx = -1, maxy = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (mask[y * w + x]) {
        n++; sx += x; sy += y;
        if (x < minx) minx = x; if (x > maxx) maxx = x;
        if (y < miny) miny = y; if (y > maxy) maxy = y;
      }
  return { n, cx: n ? sx / n : 0, cy: n ? sy / n : 0, bbox: { x: minx, y: miny, w: maxx - minx + 1, h: maxy - miny + 1 } };
}
function connectedComponents(fg, w, h) {
  const label = new Int32Array(w * h).fill(-1);
  const comps = [];
  const stack = [];
  for (let i = 0; i < w * h; i++) {
    if (!fg[i] || label[i] !== -1) continue;
    const id = comps.length;
    let n = 0, touchBorder = false, sx = 0, sy = 0;
    stack.length = 0; stack.push(i); label[i] = id;
    while (stack.length) {
      const p = stack.pop(); n++;
      const x = p % w, y = (p / w) | 0; sx += x; sy += y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touchBorder = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (fg[q] && label[q] === -1) { label[q] = id; stack.push(q); }
      }
    }
    comps.push({ id, n, touchBorder, cx: sx / n, cy: sy / n });
  }
  return { comps, label };
}

// ---------------- isolation ----------------
function isolateKey(img, threshold) {
  const { avg } = cornerColour(img);
  const mask = new Uint8Array(img.w * img.h);
  let borderMatch = 0, borderN = 0;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const i = y * img.w + x;
      const d = dist(px(img, x, y), avg);
      mask[i] = d > threshold ? 1 : 0;
      if (x < 4 || y < 4 || x >= img.w - 4 || y >= img.h - 4) { borderN++; if (!mask[i]) borderMatch++; }
    }
  return { mask, mode: "key", bg: avg, borderBgFrac: borderMatch / borderN };
}
function isolateFlood(img, tol, protect) {
  // Two-seed watershed (classic seeded segmentation): border ring seeds
  // BACKGROUND, the small protect ellipse (torso core) seeds HERO. Each
  // unclaimed pixel is claimed across the lowest colour-STEP edge first
  // (classic watershed priority = local gradient height, NOT accumulated
  // path cost — accumulation would let the flat background outrun the
  // textured costume); steps above `tol` are hard edges neither side may
  // cross. The hero side starts inside the costume, so it wins the
  // costume/skin interior before a background gradient leak can tunnel
  // in; scenery is claimed from the border before the hero side can leak
  // out across a hard edge.
  const { w, h } = img;
  const N = w * h;
  const owner = new Uint8Array(N); // 0 unclaimed, 1 bg, 2 hero
  // Float64 is load-bearing: Float32 rounding can store a step slightly
  // BELOW the pushed double, and the pop-time check (c > cost) would then
  // reject the pixel's own best entry — measured: 12k/75k pushed pixels
  // poisoned and the claim frontier died (independent-scorer session).
  const cost = new Float64Array(N).fill(Infinity);
  const heap = []; // [cost, idx, owner]
  const push = (c, i, o) => {
    heap.push([c, i, o]);
    let k = heap.length - 1;
    while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        let l = 2 * k + 1, r = l + 1, m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
      }
    }
    return top;
  };
  for (let x = 0; x < w; x++) { push(0, x, 1); push(0, (h - 1) * w + x, 1); }
  for (let y = 0; y < h; y++) { push(0, y * w, 1); push(0, y * w + w - 1, 1); }
  // Hero seeds: main torso-core ellipse (protect) PLUS small centreline
  // seeds (hair/face/thighs/boots). Internal costume boundaries (blue
  // suit -> red boot, skin -> hair) are hard edges no flood can cross at
  // any tolerable threshold, so each body colour-island needs its own
  // seed inside it. Centreline seeds that land in background (e.g. the
  // gap between apart legs) form tiny islands the keep-rule below drops.
  const seedZones = [
    { cx: protect.cx, cy: protect.cy, rx: protect.rx, ry: protect.ry },
    { cx: protect.cx, cy: 0.10, rx: 0.030, ry: 0.020 },
    { cx: protect.cx, cy: 0.20, rx: 0.035, ry: 0.030 },
    { cx: protect.cx, cy: 0.68, rx: 0.050, ry: 0.050 },
    { cx: protect.cx, cy: 0.86, rx: 0.040, ry: 0.050 },
  ];
  for (const z of seedZones)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const dx = (x / w - z.cx) / z.rx, dy = (y / h - z.cy) / z.ry;
        if (dx * dx + dy * dy <= 1) push(0, y * w + x, 2);
      }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (heap.length) {
    const [c, p, o] = pop();
    if (owner[p]) continue;
    if (c > cost[p]) continue;
    owner[p] = o; cost[p] = c;
    const x = p % w, y = (p / w) | 0;
    const pc = px(img, x, y);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const q = ny * w + nx;
      if (owner[q]) continue;
      const step = dist(px(img, nx, ny), pc);
      if (step > tol) continue;
      if (step < cost[q]) { cost[q] = step; push(step, q, o); }
    }
  }
  const bg = owner.map((v) => (v === 1 ? 1 : 0));
  let fg = new Uint8Array(N);
  for (let i = 0; i < N; i++) fg[i] = owner[i] === 2 ? 1 : 0;
  // hero = the component containing the protect-ellipse centre pixel
  // (the ellipse is a small torso core the flood may not enter, so the
  // centre is guaranteed hero interior; everything else is scenery)
  const { comps, label } = connectedComponents(fg, w, h);
  const centreId = label[Math.round(protect.cy * (h - 1)) * w + Math.round(protect.cx * (w - 1))];
  let best = comps.find((c) => c.id === centreId) || null;
  if (!best) best = comps.reduce((a, b) => (b.n > (a?.n ?? 0) ? b : a), null);
  if (process.env.FSC_DEBUG) {
    let nHero = 0, nBg = 0, nUn = 0;
    for (let i = 0; i < N; i++) { if (owner[i] === 2) nHero++; else if (owner[i] === 1) nBg++; else nUn++; }
    console.log(`[fsc-debug] flood tol=${tol} heroClaimed=${nHero} bgClaimed=${nBg} unclaimed=${nUn} comps=${comps.length} centreComp=${best?.n}`);
  }
  // Keep rule v2: centre component PLUS any hero-claimed island whose
  // centroid lies inside the centre component's bbox expanded 15%
  // (boots/hair islands cut off by internal hard edges). Distant scenery
  // leaks fall outside the expanded bbox and are discarded.
  let keepIds = new Set();
  if (best) {
    keepIds.add(best.id);
    // bbox of centre component from label scan
    let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
    for (let i = 0; i < w * h; i++) if (label[i] === best.id) {
      const x = i % w, y = (i / w) | 0;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
    const bw = bx1 - bx0, bh = by1 - by0;
    for (const c of comps) {
      if (c.id === best.id) continue;
      if (c.cx >= bx0 - 0.15 * bw && c.cx <= bx1 + 0.15 * bw && c.cy >= by0 - 0.15 * bh && c.cy <= by1 + 0.15 * bh) keepIds.add(c.id);
    }
  }
  const discarded = comps.filter((c) => !keepIds.has(c.id)).reduce((s, c) => s + c.n, 0);
  const total = fg.reduce((s, v) => s + v, 0);
  const kept = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (keepIds.has(label[i])) kept[i] = 1;
  return { mask: kept, mode: "flood+cc", comps: comps.length, discardedFrac: total ? discarded / total : 0, borderBgFrac: bg.reduce((s, v) => s + v, 0) / (w * h) };
}
function fillHoles(mask, w, h, maxFrac) {
  const { comps, label } = connectedComponents(mask.map((v) => (v ? 0 : 1)), w, h);
  const fgN = mask.reduce((s, v) => s + v, 0);
  let filled = 0, filledPx = 0;
  const out = Uint8Array.from(mask);
  for (const c of comps) {
    if (c.touchBorder) continue;
    if (c.n <= maxFrac * fgN) {
      filled++; filledPx += c.n;
      for (let i = 0; i < w * h; i++) if (label[i] === c.id) out[i] = 1;
    }
  }
  return { mask: out, filledHoles: filled, filledPx };
}
function isolate(img, opts) {
  let mode = opts.isolation;
  if (mode === "auto") {
    const { spread } = cornerColour(img);
    mode = spread <= 24 ? "key" : "flood";
  }
  const r = mode === "key" ? isolateKey(img, opts.keyThreshold) : isolateFlood(img, opts.floodTol, opts.protect);
  const f = fillHoles(r.mask, img.w, img.h, opts.fillHolesFrac);
  return { ...r, mask: f.mask, holesFilled: f.filledHoles, holesPx: f.filledPx };
}
function autoConfidence(iso, img) {
  if (iso.mode.startsWith("key")) {
    const lum = (iso.bg[0] + iso.bg[1] + iso.bg[2]) / 3;
    if (lum > 235) return "LOW (near-white key colour: white costume may merge with background)";
    if (lum < 45) return "MEDIUM (dark key colour: dark costume edges may erode)";
    return "HIGH (uniform keyed background)";
  }
  return `LOW (photo flood isolation, discarded foreground frac ${((iso.discardedFrac || 0) * 100).toFixed(1)}% — busy-background reference; prefer a plain-background reference)`;
}

// ---------------- alignment ----------------
async function alignFigure(img, mask, H) {
  const st = maskStats(mask, img.w, img.h);
  if (!st.n) throw new Error("empty mask after isolation");
  const { bbox } = st;
  const scaledW = Math.max(1, Math.round((bbox.w / bbox.h) * H));
  const crop = await sharp(img.data, { raw: { width: img.w, height: img.h, channels: img.ch } })
    .extract({ left: bbox.x, top: bbox.y, width: bbox.w, height: bbox.h })
    .resize(scaledW, H).raw().toBuffer({ resolveWithObject: true });
  const maskImg = { data: Buffer.alloc(img.w * img.h * 3), w: img.w, h: img.h, ch: 3 };
  for (let i = 0; i < mask.length; i++) { const v = mask[i] ? 255 : 0; maskImg.data[i * 3] = maskImg.data[i * 3 + 1] = maskImg.data[i * 3 + 2] = v; }
  const mcrop = await sharp(maskImg.data, { raw: { width: img.w, height: img.h, channels: 3 } })
    .extract({ left: bbox.x, top: bbox.y, width: bbox.w, height: bbox.h })
    .resize(scaledW, H).raw().toBuffer({ resolveWithObject: true });
  const cxFrac = (st.cx - bbox.x) / bbox.w;
  return { crop, mcrop, scaledW, cxFrac, bboxStats: st };
}
function placeOnCanvas(crop, mcrop, W, H, pad) {
  const rgb = new Uint8Array(W * H * 3).fill(128);
  const mask = new Uint8Array(W * H);
  const ox = Math.round(W / 2 - crop.info.width * mcropCx(crop, mcrop));
  // centroid-x fraction recomputed on the scaled crop mask
  function mcropCx(c, m) {
    let n = 0, sx = 0;
    for (let y = 0; y < m.info.height; y++) for (let x = 0; x < m.info.width; x++)
      if (m.data[(y * m.info.width + x) * m.info.channels] > 127) { n++; sx += x; }
    return n ? sx / n / m.info.width : 0.5;
  }
  const oy = pad;
  for (let y = 0; y < crop.info.height; y++)
    for (let x = 0; x < crop.info.width; x++) {
      const cx = ox + x, cy = oy + y;
      if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
      const si = (y * crop.info.width + x) * crop.info.channels;
      const di = (cy * W + cx) * 3;
      rgb[di] = crop.data[si]; rgb[di + 1] = crop.data[si + 1]; rgb[di + 2] = crop.data[si + 2];
      if (mcrop.data[(y * mcrop.info.width + x) * mcrop.info.channels] > 127) mask[cy * W + cx] = 1;
    }
  return { rgb, mask, ox, oy };
}

// ---------------- metrics ----------------
function ssimGrey(a, b, W, H) {
  // a,b: grey Float/Uint8 arrays. Non-overlapping 8x8 windows (documented
  // simplification of Wang et al. 11x11 Gaussian-window SSIM).
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2, B = 8;
  let sum = 0, n = 0;
  for (let by = 0; by + B <= H; by += B)
    for (let bx = 0; bx + B <= W; bx += B) {
      let ma = 0, mb = 0;
      for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) { const i = y * W + x; ma += a[i]; mb += b[i]; }
      ma /= B * B; mb /= B * B;
      let va = 0, vb = 0, cov = 0;
      for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) {
        const i = y * W + x, da = a[i] - ma, db = b[i] - mb;
        va += da * da; vb += db * db; cov += da * db;
      }
      va /= B * B - 1; vb /= B * B - 1; cov /= B * B - 1;
      sum += ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
      n++;
    }
  return n ? sum / n : 0;
}
function paletteBC(ref, ren) {
  // 5-bit/channel bins, then a 3x3x3 neighbour blur so near-identical
  // colours in adjacent bins still overlap (hard bins alone would call
  // azure #0099ff and render cyan #22aadd totally different).
  const hist = (img, mask) => {
    const m = new Map(); let n = 0;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const o = i * 3;
      const k = ((img[o] >> 5) << 6) | ((img[o + 1] >> 5) << 3) | (img[o + 2] >> 5);
      m.set(k, (m.get(k) || 0) + 1); n++;
    }
    const blurred = new Map();
    for (const [k, v] of m) {
      const r = (k >> 6) & 7, g = (k >> 3) & 7, b = k & 7;
      for (let dr = -1; dr <= 1; dr++) for (let dg = -1; dg <= 1; dg++) for (let db = -1; db <= 1; db++) {
        const rr = r + dr, gg = g + dg, bb = b + db;
        if (rr < 0 || rr > 7 || gg < 0 || gg > 7 || bb < 0 || bb > 7) continue;
        const kk = (rr << 6) | (gg << 3) | bb;
        blurred.set(kk, (blurred.get(kk) || 0) + v / 27);
      }
    }
    const tot = [...blurred.values()].reduce((s, v) => s + v, 0) || 1;
    for (const k of blurred.keys()) blurred.set(k, (blurred.get(k) / tot) * n);
    return { m: blurred, raw: m, n };
  };
  const A = hist(ref.rgb, ref.mask), B = hist(ren.rgb, ren.mask);
  let bc = 0;
  for (const [k, v] of A.m) { const q = B.m.get(k); if (q) bc += Math.sqrt((v / A.n) * (q / B.n)); }
  const top = (h) => [...h.raw.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([k, v]) => ({ hex: "#" + [6, 3, 0].map((s) => Math.round((((k >> s) & 7) * 255) / 7).toString(16).padStart(2, "0")).join(""), frac: +(v / h.n).toFixed(3) }));
  return { bc, refTop: top(A), renTop: top(B) };
}
function bandMetrics(ref, ren, W, H, y0, y1) {
  let inter = 0, union = 0, mae = 0, strict = 0;
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x, a = ref.mask[i], b = ren.mask[i];
      if (a || b) union++;
      if (a && b) {
        inter++;
        const o = i * 3;
        const d0 = Math.abs(ref.rgb[o] - ren.rgb[o]), d1 = Math.abs(ref.rgb[o + 1] - ren.rgb[o + 1]), d2 = Math.abs(ref.rgb[o + 2] - ren.rgb[o + 2]);
        mae += (d0 + d1 + d2) / 3;
        if (Math.hypot(d0, d1, d2) <= FORMULA.strictDist) strict++;
      }
    }
  return {
    iou: union ? inter / union : 0,
    mae: inter ? mae / inter : 255,
    strictMatch: union ? strict / union : 0,
  };
}
function computeMetrics(ref, ren, W, H, figTop, figH) {
  const all = bandMetrics(ref, ren, W, H, 0, H);
  const grey = (im) => { const g = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const o = i * 3; g[i] = 0.299 * im.rgb[o] + 0.587 * im.rgb[o + 1] + 0.114 * im.rgb[o + 2]; } return g; };
  const pal = paletteBC(ref, ren);
  const bands = {};
  for (const [name, f0, f1] of [["head", 0, 0.16], ["torso", 0.16, 0.52], ["hips-belt", 0.52, 0.64], ["legs", 0.64, 1]]) {
    const b = bandMetrics(ref, ren, W, H, figTop + Math.round(figH * f0), figTop + Math.round(figH * f1));
    bands[name] = { iou: +b.iou.toFixed(3), mae: +b.mae.toFixed(1), strictMatch: +b.strictMatch.toFixed(3) };
  }
  return {
    iou: all.iou, mae: all.mae, colourSim: 1 - all.mae / 255, strictMatch: all.strictMatch,
    ssim: ssimGrey(grey(ref), grey(ren), W, H), palette: pal.bc, paletteRefTop: pal.refTop, paletteRenTop: pal.renTop, bands,
  };
}
const r3 = (v) => +v.toFixed(3);

// ---------------- sheets ----------------
async function maskPng(img, mask, out) {
  const buf = Buffer.alloc(img.w * img.h * 4);
  for (let i = 0; i < mask.length; i++) {
    buf[i * 4] = img.data[i * img.ch]; buf[i * 4 + 1] = img.data[i * img.ch + 1]; buf[i * 4 + 2] = img.data[i * img.ch + 2];
    buf[i * 4 + 3] = mask[i] ? 255 : 0;
  }
  await sharp(buf, { raw: { width: img.w, height: img.h, channels: 4 } })
    .flatten({ background: "#808080" }).png().toFile(out);
}
async function canvasPng(c, W, H, out) {
  await sharp(Buffer.from(c.rgb), { raw: { width: W, height: H, channels: 3 } }).png().toFile(out);
}
async function diffPng(ref, ren, W, H, out) {
  const buf = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const o = i * 3, a = ref.mask[i], b = ren.mask[i];
    let r = 128, g = 128, bl = 128;
    if (a && b) { r = 40; g = 200; bl = 60; }
    else if (a) { r = 230; g = 40; bl = 40; }
    else if (b) { r = 40; g = 80; bl = 230; }
    buf[o] = r; buf[o + 1] = g; buf[o + 2] = bl;
  }
  await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png().toFile(out);
}

// ---------------- main ----------------
async function scorePair({ reference, render, outDir, view, notes, opts }) {
  const refImg = await loadRGB(reference);
  const renImg = await loadRGB(render);
  const refIso = isolate(refImg, opts);
  const renIso = isolate(renImg, { ...opts, isolation: opts.renderIsolation });
  const FIG_H = 512, PAD = 8, W = 768, H = FIG_H + PAD * 2;
  const ra = await alignFigure(refImg, refIso.mask, FIG_H);
  const na = await alignFigure(renImg, renIso.mask, FIG_H);
  const refC = placeOnCanvas(ra.crop, ra.mcrop, W, H, PAD);
  const renC = placeOnCanvas(na.crop, na.mcrop, W, H, PAD);
  const m = computeMetrics(refC, renC, W, H, PAD, FIG_H);
  const composite = FORMULA.compute(m);
  const candidates = Object.fromEntries(Object.entries(CANDIDATE_FORMULAS).map(([k, f]) => [k, f(m)]));
  await mkdir(outDir, { recursive: true });
  await maskPng(refImg, refIso.mask, join(outDir, "isolated-reference.png"));
  await maskPng(renImg, renIso.mask, join(outDir, "isolated-render.png"));
  await canvasPng(refC, W, H, join(outDir, "aligned-reference.png"));
  await canvasPng(renC, W, H, join(outDir, "aligned-render.png"));
  await diffPng(refC, renC, W, H, join(outDir, "diff-map.png"));
  const paired = await sharp({ create: { width: W * 2 + 8, height: H, channels: 3, background: "#808080" } })
    .composite([
      { input: await sharp(Buffer.from(refC.rgb), { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left: 0, top: 0 },
      { input: await sharp(Buffer.from(renC.rgb), { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left: W + 8, top: 0 },
    ]).png().toBuffer();
  await sharp(paired).png().toFile(join(outDir, "aligned-pair.png"));

  const conf = opts.confidence ?? autoConfidence(refIso, refImg);
  const result = {
    tool: "foundry-score", formula: FORMULA.version, view,
    reference, render,
    isolation: { reference: { mode: refIso.mode, confidence: conf, holesFilled: refIso.holesFilled, discardedFrac: r3(refIso.discardedFrac || 0) }, render: { mode: renIso.mode, confidence: autoConfidence(renIso, renImg) } },
    metrics: { iou: r3(m.iou), mae: +m.mae.toFixed(1), colourSim: r3(m.colourSim), strictMatch: r3(m.strictMatch), ssim: r3(m.ssim), palette: r3(m.palette), paletteRefTop: m.paletteRefTop, paletteRenTop: m.paletteRenTop, bands: m.bands },
    composite, candidates,
    notes,
    sheets: ["aligned-pair.png", "diff-map.png", "isolated-reference.png", "isolated-render.png", "aligned-reference.png", "aligned-render.png"].map((f) => join(outDir, f)),
    ts: new Date().toISOString(),
  };
  await writeFile(join(outDir, "scorecard.json"), JSON.stringify(result, null, 2));
  await writeFile(join(outDir, "scorecard.md"), scorecardMd(result));
  return result;
}
function scorecardMd(r) {
  const m = r.metrics;
  const bandRows = Object.entries(m.bands).map(([k, b]) => `| ${k} | ${(b.iou * 100).toFixed(1)} | ${b.mae} | ${(b.strictMatch * 100).toFixed(1)} |`).join("\n");
  return `# foundry-score ${r.formula} — OFFICIAL pixel-match scorecard (${r.view})

**Composite: ${r.composite}/100** · reference \`${basename(r.reference)}\` vs render \`${basename(r.render)}\`

Formula: \`${FORMULA.describe}\`
Loop-law noise floor (measured 2026-12-14, superman round4): a loop step changing <${NOISE_FLOOR_PCT}% of the union silhouette is a void loop (see loop-diff.md).
Calibration anchors (owner verdicts): superman self-93 → owner ~20 (composite must land ~20-30); batman owner "way off but better" (~30-40). Candidate mappings this run: ${Object.entries(r.candidates).map(([k, v]) => `${k}=${v}`).join(", ")}.

Isolation confidence — reference: ${r.isolation.reference.confidence} (mode ${r.isolation.reference.mode}, holes filled ${r.isolation.reference.holesFilled}); render: ${r.isolation.render.confidence} (mode ${r.isolation.render.mode}).

| metric | value |
|---|---|
| silhouette IoU | ${m.iou} |
| masked MAE (0-255) | ${m.mae} |
| colour similarity (1-MAE/255) | ${m.colourSim} |
| strict pixel match (shape+colour, dist≤${FORMULA.strictDist}) | ${m.strictMatch} |
| SSIM (8x8 block, neutral-bg composite) | ${m.ssim} |
| palette Bhattacharyya | ${m.palette} |

Palette dominant (reference): ${m.paletteRefTop.map((p) => `${p.hex} ${p.frac}`).join(", ")}
Palette dominant (render): ${m.paletteRenTop.map((p) => `${p.hex} ${p.frac}`).join(", ")}

| region band | IoU % | MAE | strict match % |
|---|---|---|---|
${bandRows}

Loop worklist (worst-first by strict match — attack row 1 next loop):

| rank | region | strict match % | IoU % | MAE |
|---|---|---|---|---|
${Object.entries(m.bands).sort((a, b) => a[1].strictMatch - b[1].strictMatch).map(([k, b], i) => `| ${i + 1} | ${k} | ${(b.strictMatch * 100).toFixed(1)} | ${(b.iou * 100).toFixed(1)} | ${b.mae} |`).join("\n")}

Sheets: ${r.sheets.join(" · ")}
Diff map legend: green = both silhouettes, red = reference only, blue = render only.

Scorer annotation (NOT part of the number):
${r.notes.length ? r.notes.map((n) => `- ${n}`).join("\n") : "- (none recorded)"}
`;
}

// ---------------- synthetic self-test ----------------
async function selfTest(outDir) {
  await mkdir(outDir, { recursive: true });
  const mk = async (name, draw) => {
    const W = 200, H = 300;
    const buf = Buffer.alloc(W * H * 3, 0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 3; const c = draw(x, y); buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; }
    const p = join(outDir, name);
    await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png().toFile(p);
    return p;
  };
  const person = (wide) => (x, y) => {
    const inBody = x > 100 - (wide ? 35 : 20) && x < 100 + (wide ? 35 : 20) && y > 60 && y < 260;
    const inHead = x > 90 && x < 110 && y > 30 && y < 60;
    return inBody ? (wide ? [30, 30, 200] : [200, 30, 30]) : inHead ? [230, 180, 140] : [10, 10, 40];
  };
  const opts = { isolation: "key", renderIsolation: "key", keyThreshold: 30, floodTol: 20, fillHolesFrac: 0.03, protect: { cx: 0.5, cy: 0.5, rx: 0.2, ry: 0.45 }, confidence: "HIGH (self-test)" };
  const a = await mk("self-a.png", person(0));
  const bSame = await mk("self-b-same.png", person(0));
  const bShift = await mk("self-b-shift.png", person(true)); // wider + blue: alignment cannot hide shape/colour diffs
  const rSame = await scorePair({ reference: a, render: bSame, outDir: join(outDir, "same"), view: "self-test-same", notes: [], opts });
  const rShift = await scorePair({ reference: a, render: bShift, outDir: join(outDir, "shift"), view: "self-test-shift", notes: [], opts });
  const pass = rSame.composite >= 98 && rShift.composite < rSame.composite && rShift.metrics.iou < 0.9;
  console.log(`self-test same=${rSame.composite} shift=${rShift.composite} shiftIoU=${rShift.metrics.iou} -> ${pass ? "PASS" : "FAIL"}`);
  return pass ? 0 : 1;
}

// ---------------- loop-over-loop movement (loop law v2) ----------------
// Per-step pixel-diff between consecutive loop front renders, aligned the
// same way the scorer aligns (key isolation -> bbox/centroid -> equal
// height). changedPct = % of the union silhouette whose colour moved by
// more than the strict-match distance — "did this loop visibly change
// anything, and where". The noise floor below is MEASURED from steps the
// builder's own ledger classifies as params-only polish; loop law v2
// counts a loop only if changedPct clears it (or composite moves >=2).
// Measured 2026-12-14 on superman round4-loop01→11 fronts: every
// params-only step (R8 teeth smoothing 1.0%, R9 trial/revert 0.7%,
// R10 hair params 1.1%, R11 micro-batch 2.1%) moved ≤2.1% of the union
// silhouette; every genuine part rebuild moved ≥3.9% (cape wrap fix
// 3.9%, shield+belt rebuild 4.9%, hair system 17.2%). Floor = 3.0%
// sits between the two clusters. Distribution over 22 steps: median
// 2.7%, p25 1.0%, max 31.4% (shots/score/superman-loopdiff/).
const NOISE_FLOOR_PCT = 3.0;
async function loopDiff(character, outDir) {
  const dir = join(appDir, "shots", character);
  const names = (await readdir(dir))
    .filter((e) => /^round\d+-loop\d+[a-z]?$/.test(e))
    .sort();
  const frames = [];
  for (const n of names) {
    const p = join(dir, n, "front.png");
    try { await stat(p); } catch { continue; }
    const img = await loadRGB(p);
    const iso = isolate(img, { isolation: "key", renderIsolation: "key", keyThreshold: 28, floodTol: 70, fillHolesFrac: 0.03, protect: { cx: 0.48, cy: 0.45, rx: 0.07, ry: 0.30 }, confidence: null });
    const a = await alignFigure(img, iso.mask, 512);
    frames.push({ name: n, canvas: placeOnCanvas(a.crop, a.mcrop, 768, 528, 8) });
  }
  const steps = [];
  const bandCum = { head: 0, torso: 0, "hips-belt": 0, legs: 0 };
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1], cur = frames[i];
    const all = bandMetrics(prev.canvas, cur.canvas, 768, 528, 0, 528);
    const bands = {};
    for (const [name, f0, f1] of [["head", 0, 0.16], ["torso", 0.16, 0.52], ["hips-belt", 0.52, 0.64], ["legs", 0.64, 1]]) {
      const b = bandMetrics(prev.canvas, cur.canvas, 768, 528, 8 + Math.round(512 * f0), 8 + Math.round(512 * f1));
      bands[name] = { changedPct: +((1 - b.strictMatch) * 100).toFixed(1), iou: +b.iou.toFixed(3) };
      bandCum[name] += bands[name].changedPct;
    }
    steps.push({
      from: prev.name, to: cur.name,
      changedPct: +((1 - all.strictMatch) * 100).toFixed(1),
      iou: +all.iou.toFixed(3), mae: +all.mae.toFixed(1), bands,
    });
  }
  const pcts = steps.map((s) => s.changedPct).sort((x, y) => x - y);
  const pct = (q) => pcts[Math.min(pcts.length - 1, Math.floor(q * pcts.length))] ?? 0;
  // Tail analysis (loop law v2 evidence): the last 4 steps are the
  // current plateau. A band whose tail-4 movement sum stays under the
  // noise floor never moved while the loop was stalling — attacking it
  // needs a different METHOD, not more loops on the same knobs.
  const tailSteps = steps.slice(-4);
  const tailBands = {};
  for (const name of Object.keys(bandCum)) {
    const sum = +tailSteps.reduce((s, st) => s + (st.bands[name]?.changedPct ?? 0), 0).toFixed(1);
    tailBands[name] = { tail4ChangedPct: sum, neverMovedInTail: sum < NOISE_FLOOR_PCT };
  }
  const voidSteps = steps.filter((s) => s.changedPct < NOISE_FLOOR_PCT).length;
  const result = { tool: "foundry-score loop-diff", character, frames: frames.map((f) => f.name), steps, dist: { min: pcts[0], p25: pct(0.25), median: pct(0.5), p75: pct(0.75), max: pcts[pcts.length - 1] }, bandCumulativeChangedPct: Object.fromEntries(Object.entries(bandCum).map(([k, v]) => [k, +v.toFixed(1)])), noiseFloorPct: NOISE_FLOOR_PCT, stepCount: steps.length, voidStepCount: voidSteps, tail4: { steps: tailSteps.map((s) => `${s.from}→${s.to}`), bands: tailBands, neverMovedBands: Object.entries(tailBands).filter(([, b]) => b.neverMovedInTail).map(([k]) => k) } };
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "loop-diff.json"), JSON.stringify(result, null, 2));
  const rows = steps.map((s) => `| ${s.from} → ${s.to} | ${s.changedPct}% | ${s.iou} | ${s.mae} | ${s.bands.head.changedPct}% | ${s.bands.torso.changedPct}% | ${s.bands["hips-belt"].changedPct}% | ${s.bands.legs.changedPct}% |`).join("\n");
  const md = `# foundry-score loop-diff — ${character} (loop law v2 movement)\n\nAligned front-render pixel movement per loop step. changed% = union-silhouette pixels whose colour moved >${FORMULA.strictDist} (same threshold as strict-match).\n\nNoise floor (measured, see below): **${NOISE_FLOOR_PCT}%** — a step below this changed nothing visible; loop law v2 voids it.\n\n| step | changed % | IoU | MAE | head % | torso % | hips % | legs % |\n|---|---|---|---|---|---|---|---|\n${rows}\n\nDistribution: min ${result.dist.min}% · p25 ${result.dist.p25}% · median ${result.dist.median}% · p75 ${result.dist.p75}% · max ${result.dist.max}%\n\nCumulative movement per band over the round (sum of step changed%): ${Object.entries(result.bandCumulativeChangedPct).map(([k, v]) => `${k} ${v}%`).join(" · ")}

Void steps (changed% < ${NOISE_FLOOR_PCT}% floor, loop law v2): ${result.voidStepCount}/${result.stepCount} steps.

Tail plateau (last 4 steps: ${result.tail4.steps.join(", ") || "—"}):

| band | tail-4 movement % | verdict |
|---|---|---|
${Object.entries(result.tail4.bands).map(([k, b]) => `| ${k} | ${b.tail4ChangedPct}% | ${b.neverMovedInTail ? "NEVER MOVED in tail" : "moved"} |`).join("\n")}

Never-moved bands in tail: ${result.tail4.neverMovedBands.length ? result.tail4.neverMovedBands.join(", ") : "(none)"} — attack these with a different method next; more loops on stalled bands are void under loop law v2.
`;
  await writeFile(join(outDir, "loop-diff.md"), md);
  console.log(md);
  return result;
}

async function latestBatteryFront(slug) {
  const dir = join(appDir, "shots/battery");
  const entries = (await readdir(dir)).filter((e) => e.startsWith(`${slug}-`)).sort();
  for (const e of [...entries].reverse()) {
    const p = join(dir, e, "renders", "views-front.png");
    try { await stat(p); return p; } catch { /* next */ }
  }
  return null;
}

if (args.includes("--self-test")) {
  process.exit(await selfTest(opt("--out", join(appDir, "shots/score/self-test"))));
}
if (args.includes("--loop-diff")) {
  const slug = opt("--character", "superman");
  await loopDiff(slug, opt("--out", join(appDir, "shots/score", `${slug}-loopdiff`)));
  process.exit(0);
}
const character = opt("--character");
const view = opt("--view", "front");
const reference = opt("--reference", character ? join(appDir, "characters", character, "reference.jpg") : null);
let render = opt("--render");
if (!render && character) render = await latestBatteryFront(character);
if (!reference || !render) { console.error("need --character (+latest battery front) or explicit --reference/--render"); process.exit(2); }
const stats = await stat(render).catch(() => null);
if (!stats) { console.error(`render not found: ${render}`); process.exit(2); }
const outDir = opt("--out", join(appDir, "shots/score", `${character || "pair"}-${view}`));
const opts = {
  isolation: opt("--isolation", "auto"),
  renderIsolation: opt("--render-isolation", "key"),
  keyThreshold: +(opt("--key-threshold", "28")),
  floodTol: +(opt("--flood-tol", "70")), // watershed hard-edge step threshold
  fillHolesFrac: +(opt("--fill-holes-frac", "0.03")),
  protect: { cx: +(opt("--protect-cx", "0.48")), cy: +(opt("--protect-cy", "0.45")), rx: +(opt("--protect-rx", "0.07")), ry: +(opt("--protect-ry", "0.30")) },
  confidence: opt("--confidence") || null,
};
const notes = optAll("--note");
const result = await scorePair({ reference, render, outDir, view, notes, opts });
console.log(`foundry-score ${result.formula} composite=${result.composite}/100 IoU=${result.metrics.iou} strict=${result.metrics.strictMatch} colourSim=${result.metrics.colourSim} palette=${result.metrics.palette} ssim=${result.metrics.ssim}`);
console.log(`candidates: ${Object.entries(result.candidates).map(([k, v]) => `${k}=${v}`).join(" ")}`);
console.log(`scorecard: ${join(outDir, "scorecard.md")}`);
if (args.includes("--ledger")) {
  if (!character) { console.error("--ledger needs --character"); process.exit(2); }
  const ledger = join(appDir, "characters", character, "notes.md");
  const m = result.metrics;
  const section = `\n## OFFICIAL SCORE — foundry-score ${result.formula} (independent scorer, ${result.ts.slice(0, 10)})\n\n**Composite ${result.composite}/100** (${view}). IoU ${m.iou} · strict pixel match ${m.strictMatch} · colourSim ${m.colourSim} (MAE ${m.mae}) · palette ${m.palette} · SSIM ${m.ssim}. Isolation confidence (reference): ${result.isolation.reference.confidence}. Sheets: ${result.sheets.join(" · ")}. Full scorecard: ${join(outDir, "scorecard.md")}. Formula: ${FORMULA.describe}\n${notes.length ? notes.map((n) => `- annotation: ${n}`).join("\n") + "\n" : ""}`;
  await appendFile(ledger, section);
  console.log(`ledger appended: ${ledger}`);
}
