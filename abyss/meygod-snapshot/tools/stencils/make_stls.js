#!/usr/bin/env node
/* MeyGOD 3D-print stencil STLs — direct from the Noto Devanagari glyph outlines.

   No Blender, no modifiers. Per glyph:
     bezier outlines are flattened to polylines in mm, scaled to the build plate.
     Glyph rings with enclosed counters (e.g. प's bowl) are auto-bridged so no
     island prints loose. The solid is computed with polygon-clipping booleans,
     triangulated with earcut (holes keyhole-cut to the boundary — native
     hole-bridging left slits), written as a clean binary STL.

   Cookie-cutter mode (default): raised wall ring around the glyph hole on a
   one-layer square splash skirt. --flat: solid 0.8mm plates (verified manifold).

   Usage:
     node make_stls.js [--style=sans|serif] [--weight=Black]
                       [--thickness=0.8] [--bed=220] [--bridge=3]
                       [--wall-thickness=3] [--wall-height=2.5] [--flange=5] [--base=0.28]
                       [--gap=0.28] [--batch=4] [--scale=1] [--out=out] [--flat]
                       (scale 0.56 = 44% smaller; batch 4 = 3 stacks of 4 plates)

   Outputs: out/3d/stl/plate_{nn}_{name}.stl     individual stencils
            out/3d/stl/meygod-stack-{a}-{b}.stl  breakaway stacks (flat mode only)
*/
const earcut = require("earcut").default ?? require("earcut");
const fs = require("fs");
const opentype = require("opentype.js");
const path = require("path");
const os = require("os");
const polygonClipping = require("polygon-clipping");

const args = process.argv.slice(2);
const value = (name, dflt) => {
  const a = args.find((x) => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3) : dflt;
};
const flag = (name) => args.includes(`--${name}`);

const STYLE = value("style", "sans");
const WEIGHT = value("weight", "Black");
const THICK = parseFloat(value("thickness", "0.8"));
const BED = parseFloat(value("bed", "220"));
const BRIDGE_W = parseFloat(value("bridge", "3"));
const SCALE = parseFloat(value("scale", "1")); // 0.56 = 44% smaller
const OUT = path.resolve(__dirname, value("out", "out"));
const PAD = 18;
const ROUND = 4;

// cookie-cutter design (default): raised wall ring around the hole + 1-layer splash base
const CUTTER = !flag("flat");
const WALL_THICK = parseFloat(value("wall-thickness", "3"));
const WALL_HEIGHT = parseFloat(value("wall-height", "2.5"));
const FLANGE = parseFloat(value("flange", "5")); // square sits 5mm beyond the wall
const BASE = parseFloat(value("base", "0.28"));

// MeyGOD / FESTIVAL letter stencils (--letters): countdown-site fonts + sizes.
// FESTIVAL_FONT / TITLE_FONT = 0.09 / 0.155 (src/lib/vigil-layout.ts).
const LETTERS = flag("letters");
const MEYGOD_CAP = 100; // mm — Ruthless caps match the Sanskrit glyph height
const CHAKRA_BOLD = path.join(os.homedir(), ".local/share/fonts/chakra-petch/ChakraPetch-Bold.ttf");
const RUTHLESS = path.join(__dirname, "..", "..", "public", "fonts", "RuthlessWreckinOne-7YlK.ttf");

const NOTO = "/usr/share/fonts/truetype/noto";
const loadFont = () => {
  const files =
    STYLE === "serif"
      ? [`${NOTO}/NotoSerifDevanagari-${WEIGHT}.ttf`, `${NOTO}/NotoSerifDevanagari-Regular.ttf`]
      : [`${NOTO}/NotoSansDevanagari-${WEIGHT}.ttf`, `${NOTO}/NotoSansDevanagari-Regular.ttf`];
  for (const f of files) if (fs.existsSync(f)) return opentype.loadSync(f);
  throw new Error(`no font for ${STYLE}/${WEIGHT}`);
};

const GLYPHS = [
  { ch: "ॐ", key: "01", name: "om" },
  { ch: "म", key: "02", name: "mrityu" },
  { ch: "ई", key: "03", name: "isvara" },
  { ch: "व", key: "04", name: "vira" },
  { ch: "य", key: "05", name: "yajna" },
  { ch: "क", key: "06", name: "karma" },
  { ch: "प", key: "07", name: "punarjanma" },
  { ch: "स", key: "08", name: "sophia" },
  { ch: "श", key: "09", name: "shunya" },
  { ch: "ज", key: "10", name: "janma" },
  { ch: "न", key: "11", name: "nara" },
  { ch: "ब", key: "12", name: "bodhi" },
];

/* --- bezier flattening (units -> mm via scale/offset) --- */
const FLAT_TOL = 0.5;

const quadSub = (p0, p1, c, out, s, ox, oy, depth) => {
  const chord = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const flat = Math.hypot(c[0] - p0[0], c[1] - p0[1]) + Math.hypot(c[0] - p1[0], c[1] - p1[1]);
  if (depth > 10 || flat - chord < FLAT_TOL) return;
  const a = [(p0[0] + c[0]) / 2, (p0[1] + c[1]) / 2];
  const b = [(c[0] + p1[0]) / 2, (c[1] + p1[1]) / 2];
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  quadSub(p0, m, a, out, s, ox, oy, depth + 1);
  out.push([m[0] * s + ox, m[1] * s + oy]);
  quadSub(m, p1, b, out, s, ox, oy, depth + 1);
};

const cubicSub = (p0, p1, c1, c2, out, s, ox, oy, depth) => {
  const chord = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const flat =
    Math.hypot(c1[0] - p0[0], c1[1] - p0[1]) +
    Math.hypot(c2[0] - p1[0], c2[1] - p1[1]);
  if (depth > 12 || flat - chord < FLAT_TOL) return;
  const a = [(p0[0] + c1[0]) / 2, (p0[1] + c1[1]) / 2];
  const b = [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2];
  const c = [(c2[0] + p1[0]) / 2, (c2[1] + p1[1]) / 2];
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
  const p = [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2];
  cubicSub(p0, p, a, m, out, s, ox, oy, depth + 1);
  out.push([p[0] * s + ox, p[1] * s + oy]);
  cubicSub(p, p1, n, c, out, s, ox, oy, depth + 1);
};

const flattenRing = (cmds, s, ox, oy) => {
  const pts = [];
  let cur = null;
  let start = null;
  const push = (x, y) => pts.push([x * s + ox, y * s + oy]);
  for (const c of cmds) {
    if (c.type === "M") {
      cur = [c.x, c.y];
      start = cur;
      push(c.x, c.y);
    } else if (c.type === "L") {
      cur = [c.x, c.y];
      push(c.x, c.y);
    } else if (c.type === "Q") {
      quadSub(cur, [c.x, c.y], [c.x1, c.y1], pts, s, ox, oy, 0);
      cur = [c.x, c.y];
      push(c.x, c.y);
    } else if (c.type === "C") {
      cubicSub(cur, [c.x, c.y], [c.x1, c.y1], [c.x2, c.y2], pts, s, ox, oy, 0);
      cur = [c.x, c.y];
      push(c.x, c.y);
    } else if (c.type === "Z") {
      cur = start;
    }
  }
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (first && last && Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6) {
    pts.pop();
  }
  // drop near-duplicate consecutive points (keeps rings clean for booleans)
  const clean = [];
  for (const p of pts) {
    const l = clean[clean.length - 1];
    if (l && Math.hypot(p[0] - l[0], p[1] - l[1]) < 0.02) continue;
    clean.push(p);
  }
  return clean;
};

const getGlyphRingsMm = (font, ch, scale, ox, oy) => {
  const p = font.getPath(ch, 0, 0, 1000);
  const rings = [];
  let cur = [];
  for (const c of p.commands) {
    if (c.type === "M") {
      if (cur.length) rings.push(cur);
      cur = [c];
    } else {
      cur.push(c);
    }
  }
  if (cur.length) rings.push(cur);
  return rings
    .map((cmds) => flattenRing(cmds, scale, ox, oy))
    .filter((r) => r.length >= 3);
};

/* rounded plate rectangle polygon (mm) — clean single loop, no repeated points */
const roundRectPts = (cx, cy, w, h, r, arcPts = 6) => {
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const x1 = cx + w / 2;
  const y1 = cy + h / 2;
  const pts = [];
  const pushArc = (ccx, ccy, a0, a1) => {
    for (let i = 1; i <= arcPts; i++) {
      const a = ((a0 + ((a1 - a0) * i) / arcPts) * Math.PI) / 180;
      pts.push([ccx + r * Math.cos(a), ccy + r * Math.sin(a)]);
    }
  };
  pts.push([x0, y0 + r]);
  pushArc(x0 + r, y0 + r, 180, 270);
  pts.push([x1 - r, y0]);
  pushArc(x1 - r, y0 + r, -90, 0);
  pts.push([x1, y1 - r]);
  pushArc(x1 - r, y1 - r, 0, 90);
  pts.push([x0 + r, y1]);
  pushArc(x0 + r, y1 - r, 90, 180);
  return pts;
};

/* --- polygon helpers --- */
const ringArea = (ring) => {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
};
const makeCCW = (ring) => (ringArea(ring) < 0 ? [...ring].reverse() : ring);
const makeCW = (ring) => (ringArea(ring) > 0 ? [...ring].reverse() : ring);
const pointInRing = (pt, ring) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
};

/* thin solid rect connecting a counter (island) to the plate, through the cut */
const makeBridge = (hole, outer, w) => {
  let best = null;
  for (const a of hole) {
    for (const b of outer) {
      const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      if (!best || d < best.d) best = { d, p1: a, p2: b };
    }
  }
  const [x1, y1] = best.p1;
  const [x2, y2] = best.p2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const hw = w / 2;
  const e = 0.6; // sink into both rings so no sliver gaps remain
  const p1x = x1 - (dx / len) * e;
  const p1y = y1 - (dy / len) * e;
  const p2x = x2 + (dx / len) * e;
  const p2y = y2 + (dy / len) * e;
  return makeCCW([
    [p1x + nx * hw, p1y + ny * hw],
    [p2x + nx * hw, p2y + ny * hw],
    [p2x - nx * hw, p2y - ny * hw],
    [p1x - nx * hw, p1y - ny * hw],
  ]);
};

/* --- STL --- */
const cross2 = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

const buildStl = (tris2d, thick) => {
  const vertMap = new Map();
  const verts = [];
  const vidx = (x, y) => {
    const k = `${x.toFixed(3)},${y.toFixed(3)}`;
    if (vertMap.has(k)) return vertMap.get(k);
    const i = verts.length;
    vertMap.set(k, i);
    verts.push([x, y]);
    return i;
  };

  const faces = [];
  let cxSum = 0;
  let cySum = 0;
  let nTri = 0;

  for (const t of tris2d) {
    let [ax, ay, bx, by, cx2, cy2] = t;
    if (cross2(ax, ay, bx, by, cx2, cy2) < 0) [bx, by, cx2, cy2] = [cx2, cy2, bx, by];
    const i = vidx(ax, ay);
    const j = vidx(bx, by);
    const k = vidx(cx2, cy2);
    cxSum += (ax + bx + cx2) / 3;
    cySum += (ay + by + cy2) / 3;
    nTri++;
    faces.push({ top: [i, j, k], bot: [i, k, j] });
  }
  const cx = cxSum / nTri;
  const cy = cySum / nTri;

  const edgeCount = new Map();
  for (const f of faces) {
    const e = [f.top[0], f.top[1], f.top[2]];
    for (let n = 0; n < 3; n++) {
      const a = e[n];
      const b = e[(n + 1) % 3];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      edgeCount.set(key, (edgeCount.get(key) || 0) + 1);
    }
  }

  const out = [];
  const P = (i, z) => ({ x: verts[i][0], y: verts[i][1], z });
  for (const f of faces) {
    out.push([P(f.top[0], thick), P(f.top[1], thick), P(f.top[2], thick)]);
    out.push([P(f.bot[0], 0), P(f.bot[1], 0), P(f.bot[2], 0)]);
  }
  for (const f of faces) {
    const e = [f.top[0], f.top[1], f.top[2]];
    for (let n = 0; n < 3; n++) {
      const a = e[n];
      const b = e[(n + 1) % 3];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (edgeCount.get(key) !== 1) continue;
      const mx = (verts[a][0] + verts[b][0]) / 2;
      const my = (verts[a][1] + verts[b][1]) / 2;
      let t0 = P(a, thick);
      let t1 = P(b, thick);
      let b0 = P(a, 0);
      let b1 = P(b, 0);
      const faceTri = (p0, p1, p2) => {
        const ux = p1.x - p0.x;
        const uy = p1.y - p0.y;
        const uz = p1.z - p0.z;
        const vx = p2.x - p0.x;
        const vy = p2.y - p0.y;
        const vz = p2.z - p0.z;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        return { nx: nx / len, ny: ny / len, nz: nz / len };
      };
      const dot = (f) => f.nx * (mx - cx) + f.ny * (my - cy);
      const f1 = faceTri(t0, t1, b1);
      const f2 = faceTri(t0, b1, b0);
      if (dot(f1) < 0) {
        [t0, t1, b0, b1] = [t1, t0, b1, b0];
      }
      out.push([t0, t1, b1]);
      out.push([t0, b1, b0]);
    }
  }
  return out;
};

/* weld the triangle soup: snap coords, dedupe vertices, drop duplicate AND
   degenerate (zero-area) faces left over from ear-clipping near-collinear rings */
const weld = (tris) => {
  const verts = [];
  const vmap = new Map();
  const vidx = (p) => {
    const k = `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`;
    if (vmap.has(k)) return vmap.get(k);
    const i = verts.length;
    vmap.set(k, i);
    verts.push({ x: p.x, y: p.y, z: p.z });
    return i;
  };
  const faceSet = new Map();
  for (const t of tris) {
    const [a, b, c] = [vidx(t[0]), vidx(t[1]), vidx(t[2])];
    const ux = verts[b].x - verts[a].x;
    const uy = verts[b].y - verts[a].y;
    const uz = verts[b].z - verts[a].z;
    const vx = verts[c].x - verts[a].x;
    const vy = verts[c].y - verts[a].y;
    const vz = verts[c].z - verts[a].z;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    if (Math.hypot(nx, ny, nz) < 1e-3) continue; // zero-area face
    const sorted = [a, b, c].sort((x, y) => x - y);
    const key = `${sorted[0]},${sorted[1]},${sorted[2]}`;
    if (faceSet.has(key)) continue; // drop duplicate face
    faceSet.set(key, [a, b, c]);
  }
  return [...faceSet.values()].map(([a, b, c]) => [verts[a], verts[b], verts[c]]);
};

const checkManifold = (tris) => {
  const vertMap = new Map();
  const key = (p) => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
  let next = 0;
  const idxOf = (p) => {
    const k = key(p);
    if (vertMap.has(k)) return vertMap.get(k);
    vertMap.set(k, next);
    return next++;
  };
  const edges = new Map();
  for (const t of tris) {
    const [a, b, c] = [idxOf(t[0]), idxOf(t[1]), idxOf(t[2])];
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const k = p < q ? `${p},${q}` : `${q},${p}`;
      edges.set(k, (edges.get(k) || 0) + 1);
    }
  }
  let bad = 0;
  for (const [k, v] of edges) if (v !== 2) bad++;
  return { verts: next, tris: tris.length, badEdges: bad };
};

const writeBinaryStl = (filepath, triangles) => {
  const buf = Buffer.alloc(80 + 4 + triangles.length * 50);
  buf.write("MeyGOD stencil", 0, 14, "ascii");
  buf.writeUInt32LE(triangles.length, 80);
  let off = 84;
  for (const t of triangles) {
    const [a, b, c] = t;
    const ux = b.x - a.x;
    const uy = b.y - a.y;
    const uz = b.z - a.z;
    const vx = c.x - a.x;
    const vy = c.y - a.y;
    const vz = c.z - a.z;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    buf.writeFloatLE(nx, off);
    buf.writeFloatLE(ny, off + 4);
    buf.writeFloatLE(nz, off + 8);
    off += 12;
    for (const p of [a, b, c]) {
      buf.writeFloatLE(p.x, off);
      buf.writeFloatLE(p.y, off + 4);
      buf.writeFloatLE(p.z, off + 8);
      off += 12;
    }
    off += 2;
  }
  fs.writeFileSync(filepath, buf);
};

/* --- plate solid builder (shared by single plates and the stack) --- */
const buildPlateSolid = (font, ch) => {
  const p = font.getPath(ch, 0, 0, 1000);
  const bb = p.getBoundingBox();
  const bbW = bb.x2 - bb.x1;
  const bbH = bb.y2 - bb.y1;
  const maxBox = BED - PAD * 2;
  const scale = Math.min(maxBox / bbW, maxBox / bbH);
  const ox = BED / 2 - (bbW / 2 + bb.x1) * scale;
  const oy = BED / 2 - (bbH / 2 + bb.y1) * scale;

  const w = bbW * scale + PAD * 2;
  const h = bbH * scale + PAD * 2;
  const plate = makeCCW(roundRectPts(BED / 2, BED / 2, w, h, ROUND));
  const rings = getGlyphRingsMm(font, ch, scale, ox, oy);

  // classify nesting: which rings are component outers vs their counters
  const outers = [];
  for (let i = 0; i < rings.length; i++) {
    const contained = rings.some(
      (r2, j) =>
        j !== i &&
        Math.abs(ringArea(r2)) > Math.abs(ringArea(rings[i])) &&
        pointInRing(rings[i][0], r2)
    );
    if (!contained) outers.push(i);
  }

  // cut polygons: [outer CCW, ...holes CW]
  let cut = [];
  for (const oi of outers) {
    const outer = rings[oi];
    const holes = rings
      .map((r, i) => (i !== oi && pointInRing(r[0], outer) ? r : null))
      .filter(Boolean);
    let poly = [makeCCW(outer), ...holes.map(makeCW)];
    // auto-bridge each counter to the plate so it prints attached
    for (const hole of holes) {
      const bridge = makeBridge(hole, outer, BRIDGE_W);
      poly = polygonClipping.difference(poly, [bridge]);
    }
    cut = polygonClipping.union(cut, poly);
  }

  let solid = polygonClipping.difference([plate], cut);

  // scale around the bed centre
  const mapPt = ([x, y]) => [
    BED / 2 + (x - BED / 2) * SCALE,
    BED / 2 + (y - BED / 2) * SCALE,
  ];
  solid = [solid[0].map((ring) => ring.map(mapPt))];

  return { solid, w: w * SCALE, h: h * SCALE };
};

/* pry notches: small semicircles cut into the plate edges, so a scraper can
   reach every 0.2mm gap in the stack */
const circlePolygon = (cx, cy, r, n = 16) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return makeCCW(pts);
};
const addPryNotches = (solid, w, h) => {
  const r = 5;
  const notch = (cx, cy) => [circlePolygon(cx, cy, r)];
  let s = solid;
  s = polygonClipping.difference(s, notch((BED - w) / 2, BED / 2));
  s = polygonClipping.difference(s, notch((BED + w) / 2, BED / 2));
  return s;
};

/* Turn a polygon-with-holes into ONE simple polygon by "keyhole" cuts: for each
   hole, connect it to the outer boundary at the closest pair of vertices and
   trace both rings. Earcut then triangulates a simple polygon — its own fragile
   hole-bridging (which left zero-width slits here) is bypassed entirely. */
const cutToSimple = (poly) => {
  let ring = poly[0].map((p) => ({ x: p[0], y: p[1] }));
  for (let hi = 1; hi < poly.length; hi++) {
    const hole = poly[hi].map((p) => ({ x: p[0], y: p[1] }));
    let best = null;
    for (const hp of hole) {
      for (const rp of ring) {
        const d = (hp.x - rp.x) ** 2 + (hp.y - rp.y) ** 2;
        if (!best || d < best.d) best = { d, hp, rp };
      }
    }
    const ri = ring.indexOf(best.rp);
    const hii = hole.indexOf(best.hp);
    ring = ring
      .slice(0, ri + 1)
      .concat(hole.slice(hii).concat(hole.slice(0, hii + 1)))
      .concat(ring.slice(ri));
  }
  return ring;
};

/* triangulate a polygon-clipping result (MultiPolygon). Each polygon's holes are
   cut to the boundary into a simple polygon (keyhole), then earcut without holes. */
const solidToTris = (multipoly) => {
  const allTris = [];
  for (const poly of multipoly) {
    if (!poly.length || poly[0].length < 3) continue;
    const ring = cutToSimple(poly);
    const flat = [];
    for (const p of ring) flat.push(p.x, p.y);
    if (flat.length < 6) continue;
    const idx = earcut(flat, null, 2);
    for (let i = 0; i < idx.length; i += 3) {
      allTris.push([
        flat[idx[i] * 2],
        flat[idx[i] * 2 + 1],
        flat[idx[i + 1] * 2],
        flat[idx[i + 1] * 2 + 1],
        flat[idx[i + 2] * 2],
        flat[idx[i + 2] * 2 + 1],
      ]);
    }
  }
  return allTris;
};

/* --- cookie-cutter: glyph at final scale, wall offset, uniform splash square --- */
const getGlyphRingsFinal = (font, ch) => {
  const p = font.getPath(ch, 0, 0, 1000);
  const bb = p.getBoundingBox();
  const bbW = bb.x2 - bb.x1;
  const bbH = bb.y2 - bb.y1;
  const maxBox = BED - PAD * 2;
  const scale = Math.min(maxBox / bbW, maxBox / bbH);
  const ox = BED / 2 - (bbW / 2 + bb.x1) * scale;
  const oy = BED / 2 - (bbH / 2 + bb.y1) * scale;
  const mapPt = ([x, y]) => [
    BED / 2 + (x - BED / 2) * SCALE,
    BED / 2 + (y - BED / 2) * SCALE,
  ];
  return getGlyphRingsMm(font, ch, scale, ox, oy).map((r) => r.map(mapPt));
};

/* letter rings at an explicit font size (mm), centred on the bed */
const getLetterRings = (font, ch, fontSizeMm) => {
  const scale = fontSizeMm / font.unitsPerEm;
  const p = font.getPath(ch, 0, 0, font.unitsPerEm);
  const bb = p.getBoundingBox();
  const bbW = bb.x2 - bb.x1;
  const bbH = bb.y2 - bb.y1;
  const ox = BED / 2 - (bbW / 2 + bb.x1) * scale;
  const oy = BED / 2 - (bbH / 2 + bb.y1) * scale;
  return getGlyphRingsMm(font, ch, scale, ox, oy).filter((r) => r.length >= 3);
};

const loadLatinFont = (file) => {
  if (!fs.existsSync(file)) throw new Error(`font not found: ${file}`);
  return opentype.loadSync(file);
};

const pickOuter = (rings) =>
  rings.reduce((m, r) => (Math.abs(ringArea(r)) > Math.abs(ringArea(m)) ? r : m));

/* inflate a ring by ~r mm via Minkowski shift-union (8 points on a circle) */
const minkowskiOffset = (ring, r) => {
  const N = 8;
  let acc = null;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const dx = r * Math.cos(a);
    const dy = r * Math.sin(a);
    const shifted = [ring.map(([x, y]) => [x + dx, y + dy])];
    acc = acc ? polygonClipping.union(acc, shifted) : shifted;
  }
  return acc;
};

const polyBBox = (multipoly) => {
  let minX = 1e9;
  let minY = 1e9;
  let maxX = -1e9;
  let maxY = -1e9;
  for (const poly of multipoly) {
    for (const ring of poly) {
      for (const [x, y] of ring) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  return { w: maxX - minX, h: maxY - minY };
};

/* one cookie-cutter stencil: raised wall ring (WALL_HEIGHT) around the hole +
   a one-layer square splash skirt (BASE) extending FLANGE beyond the wall.
   Built as a stepped solid (bottom BASE = full base; above BASE = wall ring)
   with explicit faces/walls so there are no coincident internal faces. */
const orientTri = (tri, target) => {
  const [a, b, c] = tri;
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const vz = c.z - a.z;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  if (nx * target[0] + ny * target[1] + nz * target[2] < 0) {
    tri[1] = c;
    tri[2] = b;
  }
  return tri;
};

const pointInMultipoly = (p, mp) => {
  for (const poly of mp) {
    if (!pointInRing(p, poly[0])) continue;
    if (poly.slice(1).some((r) => pointInRing(p, r))) continue;
    return true;
  }
  return false;
};

/* strip zero-length / repeated consecutive points from a ring, snap to a 0.01mm
   grid (so libtess merges collinear vertices identically across faces), then
   remove collinear middle points (ear-clipping on collinear runs produces slivers) */
const cleanRing = (ring) => {
  const snap = (v) => Math.round(v * 100) / 100;
  const out = [];
  for (const pt of ring) {
    const p = [snap(pt[0]), snap(pt[1])];
    const last = out[out.length - 1];
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.02) continue;
    out.push(p);
  }
  if (out.length > 1) {
    const f = out[0];
    const l = out[out.length - 1];
    if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 0.02) out.pop();
  }
  if (out.length > 2) {
    const res = [out[0]];
    for (let i = 1; i < out.length - 1; i++) {
      const a = out[i - 1];
      const b = out[i];
      const c = out[i + 1];
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (l1 > 1e-6 && l2 > 1e-6 && Math.abs(cr) / (l1 * l2) < 1e-2) continue;
      res.push(b);
    }
    res.push(out[out.length - 1]);
    return res;
  }
  return out;
};

/* strip zero-length / repeated consecutive points from a MultiPolygon (polygon-clipping
   sometimes closes rings with a duplicate point, which would make degenerate walls) */
const cleanPoly = (mp) =>
  mp
    .map((poly) => poly.map(cleanRing).filter((r) => r.length >= 3))
    .filter((poly) => poly.length >= 1);

/* which 2D side of edge (a->b) is the solid (from the z=0 footprint) */
const wallOutDir = (a, b, regions) => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const lnx = -dy / len;
  const lny = dx / len;
  const eps = 0.1;
  const leftIn = pointInMultipoly([mx + lnx * eps, my + lny * eps], regions);
  const rightIn = pointInMultipoly([mx - lnx * eps, my - lny * eps], regions);
  if (leftIn && !rightIn) return [lnx, lny, 0];
  return [-lnx, -lny, 0];
};

const wallQuad = (mesh, e, z0, z1, regions) => {
  const [a, b] = e;
  const dir = wallOutDir(a, b, regions);
  const a0 = { x: a[0], y: a[1], z: z0 };
  const b0 = { x: b[0], y: b[1], z: z0 };
  const b1 = { x: b[0], y: b[1], z: z1 };
  const a1 = { x: a[0], y: a[1], z: z1 };
  mesh.push(orientTri([a0, b0, b1], dir), orientTri([a0, b1, a1], dir));
};

const buildCutterMesh = (font, ch) => buildCutterMeshFromRings(getGlyphRingsFinal(font, ch));

const buildCutterMeshFromRings = (rings) => {
  const outer = pickOuter(rings);
  const counters = rings.filter((r) => r !== outer && pointInRing(r[0], outer));

  const inflated = minkowskiOffset(outer, WALL_THICK);
  const G = [outer, ...counters];
  // per-glyph square: FLANGE beyond the wall's outer extent
  const bb = polyBBox(inflated);
  const S = Math.ceil(Math.max(bb.w, bb.h) + 2 * FLANGE);
  const square = [makeCCW(roundRectPts(BED / 2, BED / 2, S, S, ROUND))];

  // bridges connect each counter to the wall (solid all the way down)
  const bridges = counters.map((c) => makeBridge(c, outer, BRIDGE_W));
  let B = polygonClipping.difference(square, G); // full base footprint, 0..BASE
  let W = polygonClipping.difference(inflated, G); // raised wall footprint, BASE..WALL_HEIGHT
  for (const br of bridges) {
    B = polygonClipping.union(B, [br]);
    W = polygonClipping.union(W, [br]);
  }
  const skirt = polygonClipping.difference(square, inflated); // visible top at BASE

  // drop degenerate ring edges before building faces/walls
  B = cleanPoly(B);
  W = cleanPoly(W);
  // the skirt's inner boundary must use the SAME ring as the wall's outer face
  const Wmain = W.reduce((a, p) => (Math.abs(ringArea(p[0])) > Math.abs(ringArea(a[0])) ? p : a));
  const skirtOuter = cleanRing(skirt.reduce((a, p) => (ringArea(p[0]) > ringArea(a[0]) ? p : a))[0]);
  const skirtFace = [skirtOuter, cleanRing(Wmain[0])];

  // Triangulate each horizontal face and collect its 2D boundary edges. Walls are
  // built from the MATCHED boundaries so faces and walls conform exactly (libtess
  // merges collinear boundary vertices, so raw-ring walls would leave slits).
  const keyOf = (a, b) => {
    const s = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    const p = s ? a : b;
    const q = s ? b : a;
    return `${p[0].toFixed(3)},${p[1].toFixed(3)}|${q[0].toFixed(3)},${q[1].toFixed(3)}`;
  };
  const faceData = (mp) => {
    const tris = solidToTris(mp);
    const count = new Map();
    const segs = new Map();
    for (const t of tris) {
      const pts = [
        [t[0], t[1]],
        [t[2], t[3]],
        [t[4], t[5]],
      ];
      for (let i = 0; i < 3; i++) {
        const k = keyOf(pts[i], pts[(i + 1) % 3]);
        count.set(k, (count.get(k) || 0) + 1);
        segs.set(k, [pts[i], pts[(i + 1) % 3]]);
      }
    }
    const boundary = [];
    for (const [k, v] of count) if (v === 1) boundary.push(segs.get(k));
    return { tris, boundary };
  };

  const FB = faceData(B); // z=0
  const FS = faceData([skirtFace]); // z=BASE
  const FW = faceData(W); // z=WALL_HEIGHT
  const kFB = new Set(FB.boundary.map((e) => keyOf(e[0], e[1])));
  const kFS = new Set(FS.boundary.map((e) => keyOf(e[0], e[1])));

  const mesh = [];
  const horiz = (fd, z, normal) => {
    for (const t of fd.tris) {
      mesh.push(
        orientTri(
          [{ x: t[0], y: t[1], z }, { x: t[2], y: t[3], z }, { x: t[4], y: t[5], z }],
          normal
        )
      );
    }
  };
  horiz(FB, 0, [0, 0, -1]); // bottom
  horiz(FS, BASE, [0, 0, 1]); // skirt top
  horiz(FW, WALL_HEIGHT, [0, 0, 1]); // wall top

  // walls between the levels, from the conforming face boundaries
  for (const e of FS.boundary) {
    if (kFB.has(keyOf(e[0], e[1]))) wallQuad(mesh, e, 0, BASE, B); // square outline 0..BASE
  }
  for (const e of FW.boundary) {
    if (kFS.has(keyOf(e[0], e[1]))) {
      wallQuad(mesh, e, BASE, WALL_HEIGHT, W); // inflated outline BASE..WALL_HEIGHT
    } else if (kFB.has(keyOf(e[0], e[1]))) {
      wallQuad(mesh, e, 0, WALL_HEIGHT, B); // hole walls, full height
    }
  }
  return { mesh: weld(mesh), S };
};

const meshBBox = (tris) => {
  let minX = 1e9;
  let minY = 1e9;
  let maxX = -1e9;
  let maxY = -1e9;
  for (const t of tris) {
    for (const p of t) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  }
  return { w: maxX - minX, h: maxY - minY };
};

/* --- main --- */
const main = () => {
  const font = loadFont();
  const stlDir = path.join(OUT, "3d", "stl");
  fs.mkdirSync(stlDir, { recursive: true });

  if (LETTERS) {
    // MeyGOD Festival letter stencils — countdown-site fonts and relative sizes.
    const chakra = loadLatinFont(CHAKRA_BOLD);
    const ruthless = loadLatinFont(RUTHLESS);
    const gCap = ruthless.getPath("G", 0, 0, ruthless.unitsPerEm).getBoundingBox();
    const MEYGOD_FONT = (MEYGOD_CAP * ruthless.unitsPerEm) / (gCap.y2 - gCap.y1);
    const FESTIVAL_FONT = (MEYGOD_FONT * 0.09) / 0.155; // site FESTIVAL/TITLE ratio

    const letters = [
      ...["M", "e", "y"].map((ch) => ({ ch, font: chakra, size: MEYGOD_FONT, name: `meygod-${ch.toLowerCase()}` })),
      ...["G", "O", "D"].map((ch) => ({ ch, font: ruthless, size: MEYGOD_FONT, name: `meygod-${ch.toLowerCase()}` })),
      ...["F", "E", "S", "T", "I", "V", "A", "L"].map((ch) => ({
        ch,
        font: ruthless,
        size: FESTIVAL_FONT,
        name: `festival-${ch.toLowerCase()}`,
      })),
    ];
    const lettersDir = path.join(stlDir, "letters");
    fs.mkdirSync(lettersDir, { recursive: true });
    for (const l of letters) {
      const { mesh, S } = buildCutterMeshFromRings(getLetterRings(l.font, l.ch, l.size));
      const m = checkManifold(mesh);
      const file = path.join(lettersDir, `${l.name}.stl`);
      writeBinaryStl(file, mesh);
      const kb = (fs.statSync(file).size / 1024).toFixed(0);
      const bb = meshBBox(mesh);
      const tag = m.badEdges === 0 ? "MANIFOLD" : `!! ${m.badEdges} OPEN EDGES !!`;
      console.log(
        `  ${tag} ${file}  ${kb}KB ${m.tris}t ${bb.w.toFixed(0)}x${bb.h.toFixed(0)}x${WALL_HEIGHT}mm ` +
          `(${l.ch} @${l.size.toFixed(0)}mm, base ${S}×${S})`
      );
    }
    console.log(
      `  letters: MeyGOD @${MEYGOD_FONT.toFixed(0)}mm + Festival @${FESTIVAL_FONT.toFixed(0)}mm (${letters.length} stencils)`
    );
    console.log(`done → ${stlDir}/letters`);
    return;
  }

  if (CUTTER) {
    // per-glyph squares (each 5mm beyond its own wall) — no uniform footprint needed
    for (const g of GLYPHS) {
      const { mesh, S } = buildCutterMesh(font, g.ch);
      const m = checkManifold(mesh);
      const file = path.join(stlDir, `plate_${g.key}_${g.name}.stl`);
      writeBinaryStl(file, mesh);
      const kb = (fs.statSync(file).size / 1024).toFixed(0);
      const bb = meshBBox(mesh);
      const tag = m.badEdges === 0 ? "MANIFOLD" : `!! ${m.badEdges} OPEN EDGES !!`;
      console.log(
        `  ${tag} ${file}  ${kb}KB ${m.tris}t ${bb.w.toFixed(0)}x${bb.h.toFixed(0)}x${WALL_HEIGHT}mm ` +
          `(wall ${WALL_THICK}mm, base ${S}×${S}@${BASE}mm)`
      );
    }
    console.log(
      `  cookie-cutter: ${WALL_THICK}mm wall x ${WALL_HEIGHT}mm + per-glyph squares (${FLANGE}mm) @${BASE}mm base`
    );
    console.log(`done → ${stlDir}`);
    return;
  }

  const allMesh = [];
  let firstW = 0;
  let firstH = 0;

  for (const g of GLYPHS) {
    const { solid, w, h } = buildPlateSolid(font, g.ch);
    if (!firstW) {
      firstW = w;
      firstH = h;
    }
    const triangles = weld(buildStl(solidToTris(solid), THICK));
    const m = checkManifold(triangles);
    const file = path.join(stlDir, `plate_${g.key}_${g.name}.stl`);
    writeBinaryStl(file, triangles);
    const kb = (fs.statSync(file).size / 1024).toFixed(0);
    const tag = m.badEdges === 0 ? "MANIFOLD" : `!! ${m.badEdges} OPEN EDGES !!`;
    console.log(
      `  ${tag} ${file}  ${kb}KB ${m.tris}t ${w.toFixed(0)}x${h.toFixed(0)}x${THICK}mm`
    );

    // collect for the stack, with pry notches
    let stackSolid = addPryNotches(solid, w, h);
    allMesh.push(weld(buildStl(solidToTris(stackSolid), THICK)));
  }

  // Method A: breakaway stacks — BATCH plates per stack, GAP between, notches aligned
  const GAP = parseFloat(value("gap", "0.2"));
  const BATCH = parseInt(value("batch", String(GLYPHS.length)), 10);
  for (let start = 0; start < allMesh.length; start += BATCH) {
    const plates = allMesh.slice(start, Math.min(start + BATCH, allMesh.length));
    const g0 = GLYPHS[start];
    const g1 = GLYPHS[start + plates.length - 1];

    let stack = [];
    for (let j = 0; j < plates.length; j++) {
      const zBase = j * (THICK + GAP);
      const seen = new Set();
      for (const t of plates[j]) {
        for (const p of t) {
          if (seen.has(p)) continue; // weld dedups verts shared across triangles
          seen.add(p);
          p.z += zBase;
        }
      }
      stack.push(...plates[j]);
    }
    const stackTris = weld(stack);
    const sm = checkManifold(stackTris);
    const suffix =
      plates.length === GLYPHS.length ? "12" : `${g0.key}-${g1.key}`;
    const stackFile = path.join(stlDir, `meygod-stack-${suffix}.stl`);
    writeBinaryStl(stackFile, stackTris);
    const skb = (fs.statSync(stackFile).size / 1048576).toFixed(2);
    const height = plates.length * THICK + (plates.length - 1) * GAP;
    console.log(
      `  ${sm.badEdges === 0 ? "MANIFOLD" : `!! ${sm.badEdges} OPEN EDGES !!`} ${stackFile}  ` +
        `${skb}MB ${sm.tris}t ${firstW.toFixed(0)}x${firstH.toFixed(0)} x ${height.toFixed(1)}mm ` +
        `(${plates.length} plates, ${GAP}mm gaps + pry notches)`
    );
  }
  console.log(`done → ${stlDir}`);
};

main();
