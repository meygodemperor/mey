#!/usr/bin/env node
/**
 * gen-map — build a committed MeyMap basemap from OpenStreetMap.
 *
 *   node scripts/gen-map.mjs --venue=bellville --out=public/maps
 *   node scripts/gen-map.mjs --lat=-33.88 --lon=18.63 --radius=600 --out=/tmp/maps
 *   node scripts/gen-map.mjs --venue=bellville --poster   # also write .svg
 *
 * Zero dependencies. Fetches Overpass once, keeps only map-worthy geometry,
 * projects WGS84 → local metres about the venue centre (x east, y south),
 * clips to the display window, Douglas–Peucker simplifies, quantises to 0.1 m,
 * and writes compact JSON.
 *
 * `--radius` is the window's HALF-HEIGHT in metres and `--aspect` (default 2)
 * its width:height ratio, so the generated window matches the map's display
 * slot. Anything outside is clipped away — without clipping, one long road
 * drags the bounds kilometres out and the venue shrinks to a dot.
 *
 * The projection and simplification are the same maths the runtime exposes in
 * `src/map/geo.ts` — this script is intentionally standalone (no TS build
 * step), so keep the two in sync if either changes.
 *
 * Run this locally and COMMIT the JSON. Never run it at build or deploy time:
 * a 400 m window is ~0.5 MB raw and ~30 s of Overpass work.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/* ------------------------------- presets ------------------------------- */

const VENUES = {
  bellville: {
    key: "bellville-athletics",
    label: "Bellville Athletics Stadium",
    lat: -33.8805777,
    lon: 18.6332426,
    radius: 700,
    aspect: 2,
  },
  "sacrifice-stronghold": {
    key: "sacrifice-stronghold",
    label: "Sacrifice Stronghold — 1 Nagenoeg, Boston, Bellville",
    lat: -33.898243,
    lon: 18.6256831,
    radius: 1777,
    aspect: 0.875,
  },
};

/* --------------------------------- cli --------------------------------- */

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] ?? "true"] : [a, "true"];
  }),
);

const venueKey = args.venue ?? "bellville";
const preset = VENUES[venueKey];
if (!preset) {
  console.error(`Unknown --venue "${venueKey}". Known: ${Object.keys(VENUES).join(", ")}`);
  process.exit(1);
}

const lat = Number(args.lat ?? preset.lat);
const lon = Number(args.lon ?? preset.lon);
const radius = Number(args.radius ?? preset.radius);
const aspect = Number(args.aspect ?? preset.aspect ?? 2);
const tolerance = Number(args.tolerance ?? 2.4);
const outDir = resolve(args.out ?? "public/maps");
const writePoster = args.poster === "true";
const fileBase = preset.key;

if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(radius)) {
  console.error("--lat, --lon and --radius must be numbers");
  process.exit(1);
}

/* The display window: half-height = radius, half-width = radius * aspect. */
const HALF_H = radius;
const HALF_W = radius * Math.max(aspect, 0.1);
/** Circumscribed circle, so Overpass returns everything the rectangle needs. */
const QUERY_R = Math.hypot(HALF_W, HALF_H);

/* ------------------------------ overpass ------------------------------ */

const QUERY = `[out:json][timeout:180];
(
  way(around:${QUERY_R},${lat},${lon})["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street|pedestrian|track|road)(_link)?$"];
  way(around:${QUERY_R},${lat},${lon})["railway"~"^(rail|light_rail|subway|tram|monorail)$"];
  way(around:${QUERY_R},${lat},${lon})["leisure"~"^(park|pitch|track|stadium|sports_centre|playground|garden|golf_course|common)$"];
  way(around:${QUERY_R},${lat},${lon})["landuse"~"^(grass|recreation_ground|meadow|forest|cemetery|village_green|reservoir)$"];
  way(around:${QUERY_R},${lat},${lon})["natural"~"^(water|wood|scrub|heath|grassland)$"];
  way(around:${QUERY_R},${lat},${lon})["building"];
);
out geom;`;

const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

async function fetchOverpass(query) {
  let lastError;
  for (const url of MIRRORS) {
    try {
      const started = Date.now();
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "meymatrix-gen-map/1.0 (venue basemap; contact: mey)",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(200_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
      const data = await res.json();
      if (!Array.isArray(data.elements)) throw new Error(`malformed response from ${url}`);
      console.log(`  overpass ${url} → ${data.elements.length} ways in ${Date.now() - started} ms`);
      return data.elements;
    } catch (error) {
      lastError = error;
      console.warn(`  mirror failed: ${error instanceof Error ? error.message : error}`);
    }
  }
  throw lastError ?? new Error("all Overpass mirrors failed");
}

/* ------------------------------ projection ------------------------------ */

const EARTH_R = 6_378_137;
const DEG = Math.PI / 180;
const CENTRE = { lat, lon };

function project(pLat, pLon) {
  const x = EARTH_R * (pLon - CENTRE.lon) * DEG * Math.cos(CENTRE.lat * DEG);
  const y = -EARTH_R * (pLat - CENTRE.lat) * DEG;
  return [x, y];
}

function simplify(line, tol) {
  if (line.length <= 2) return line.slice();
  const sq = tol * tol;
  const keep = new Array(line.length).fill(false);
  keep[0] = true;
  keep[line.length - 1] = true;
  const stack = [[0, line.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop();
    const [ax, ay] = line[start];
    const [bx, by] = line[end];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let best = 0;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const [px, py] = line[i];
      let d2;
      if (len2 === 0) {
        d2 = (px - ax) ** 2 + (py - ay) ** 2;
      } else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
        d2 = (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2;
      }
      if (d2 > best) {
        best = d2;
        index = i;
      }
    }
    if (best > sq && index > 0) {
      keep[index] = true;
      stack.push([start, index], [index, end]);
    }
  }
  return line.filter((_, i) => keep[i]);
}

/** 0.1 m quantisation, with -0 collapsed to 0. */
function q(n) {
  const v = Math.round(n * 10) / 10;
  return Object.is(v, -0) ? 0 : v;
}

function closed(ring) {
  if (ring.length < 3) return null;
  const [fx, fy] = ring[0];
  const [lx, ly] = ring[ring.length - 1];
  return fx === lx && fy === ly ? ring : [...ring, ring[0]];
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return Math.abs(a / 2);
}

/* ------------------------------- clipping -------------------------------
 * Everything is clipped to the display window, so committed bounds are exactly
 * the window (the venue fills the frame) and no road tail drags the extent out
 * kilometres. Liang–Barsky for open lines, Sutherland–Hodgman for rings.
 */

function clipSegment(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [ax + HALF_W, HALF_W - ax, ay + HALF_H, HALF_H - ay];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return null;
      continue;
    }
    const r = q[i] / p[i];
    if (p[i] < 0) {
      if (r > t1) return null;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return null;
      if (r < t1) t1 = r;
    }
  }
  return [
    ax + t0 * dx,
    ay + t0 * dy,
    ax + t1 * dx,
    ay + t1 * dy,
  ];
}

/** Clip an open line, returning zero or more contiguous runs. */
function clipLine(points) {
  const runs = [];
  let run = null;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const seg = clipSegment(ax, ay, bx, by);
    if (!seg) {
      if (run && run.length > 1) runs.push(run);
      run = null;
      continue;
    }
    const [sx, sy, ex, ey] = seg;
    const last = run && run[run.length - 1];
    const joins = last && Math.hypot(last[0] - sx, last[1] - sy) < 0.05;
    if (!joins) {
      if (run && run.length > 1) runs.push(run);
      run = [[sx, sy]];
    }
    run.push([ex, ey]);
  }
  if (run && run.length > 1) runs.push(run);
  return runs;
}

/** Clip a ring to the window (Sutherland–Hodgman, four axis-aligned edges). */
function clipRing(ring) {
  const edges = [
    { inside: (p) => p[0] >= -HALF_W, cut: (a, b) => cutX(a, b, -HALF_W) },
    { inside: (p) => p[0] <= HALF_W, cut: (a, b) => cutX(a, b, HALF_W) },
    { inside: (p) => p[1] >= -HALF_H, cut: (a, b) => cutY(a, b, -HALF_H) },
    { inside: (p) => p[1] <= HALF_H, cut: (a, b) => cutY(a, b, HALF_H) },
  ];
  let out = ring.slice();
  for (const edge of edges) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const curIn = edge.inside(cur);
      const prevIn = edge.inside(prev);
      if (curIn) {
        if (!prevIn) out.push(edge.cut(prev, cur));
        out.push(cur);
      } else if (prevIn) {
        out.push(edge.cut(prev, cur));
      }
    }
    if (out.length < 3) return [];
  }
  return out;
}

function cutX(a, b, x) {
  const t = (x - a[0]) / (b[0] - a[0] || 1);
  return [x, a[1] + (b[1] - a[1]) * t];
}

function cutY(a, b, y) {
  const t = (y - a[1]) / (b[1] - a[1] || 1);
  return [a[0] + (b[0] - a[0]) * t, y];
}

/* ---------------------------- classification ---------------------------- */

const ROAD_CLASS = {
  motorway: "1", trunk: "1", primary: "1",
  motorway_link: "1", trunk_link: "1", primary_link: "1",
  secondary: "2", tertiary: "2", secondary_link: "2", tertiary_link: "2",
  residential: "3", unclassified: "3", service: "3", living_street: "3", road: "3", pedestrian: "3",
  footway: "4", path: "4", steps: "4", cycleway: "4", track: "4", bridleway: "4",
};

function roadTier(tags) {
  const hw = tags.highway;
  if (!hw) return null;
  return ROAD_CLASS[hw] ?? (hw.endsWith("_link") ? "2" : null);
}

function isGreen(tags) {
  if (["park", "pitch", "track", "stadium", "sports_centre", "playground", "garden", "golf_course", "common"].includes(tags.leisure)) return true;
  if (["grass", "recreation_ground", "meadow", "forest", "cemetery", "village_green"].includes(tags.landuse)) return true;
  return ["wood", "scrub", "heath", "grassland"].includes(tags.natural);
}

function isWater(tags) {
  return tags.natural === "water" || tags.landuse === "reservoir";
}

/* -------------------------------- build -------------------------------- */

function build(elements) {
  const layers = { water: [], green: [], building: [], rail: [], road: { 1: [], 2: [], 3: [], 4: [] } };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  const trackBounds = (line) => {
    for (const [x, y] of line) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  };

  const pushLine = (bucket, points, tol = tolerance) => {
    for (const run of clipLine(points)) {
      const line = simplify(run, tol).map(([x, y]) => [q(x), q(y)]);
      if (line.length < 2) continue;
      bucket.push(line);
      trackBounds(line);
    }
  };

  const pushRing = (bucket, points, minArea, tol = tolerance) => {
    const ring = clipRing(points);
    if (ring.length < 3) return;
    const closedRing = closed(ring.map(([x, y]) => [q(x), q(y)]));
    if (!closedRing || ringArea(closedRing) < minArea) return;
    bucket.push(closedRing);
    trackBounds(closedRing);
  };

  for (const el of elements) {
    if (el.type !== "way" || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
    const tags = el.tags ?? {};
    const raw = el.geometry.map((g) => project(g.lat, g.lon));

    if (tags.highway) {
      const tier = roadTier(tags);
      if (!tier) continue;
      pushLine(layers.road[tier], raw);
      continue;
    }

    if (tags.railway) {
      pushLine(layers.rail, raw, tolerance * 1.2);
      continue;
    }

    if (isWater(tags)) {
      pushRing(layers.water, raw, 25, tolerance * 1.4);
      continue;
    }

    if (isGreen(tags)) {
      pushRing(layers.green, raw, 40, tolerance * 1.4);
      continue;
    }

    if (tags.building && tags.building !== "no") {
      pushRing(layers.building, raw, 12);
    }
  }

  // Bounds are the window itself — geometry is clipped to it, and a camera
  // fitted to the window always frames the venue the same way.
  minX = -HALF_W;
  minY = -HALF_H;
  maxX = HALF_W;
  maxY = HALF_H;

  return {
    version: 1,
    venueKey: preset.key,
    centre: { lat, lon },
    bounds: { minX: q(minX), minY: q(minY), maxX: q(maxX), maxY: q(maxY) },
    layers,
    attribution: "© OpenStreetMap contributors",
  };
}

/* ------------------------------- poster ------------------------------- */

const POSTER_PALETTE = {
  ground: "#faf8f6",
  ink: "#1a0b0b",
  accent: "#ff4400",
  accent2: "#ff7a1a",
};

function ringPath(ring) {
  return `M${ring.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

function linePath(line) {
  return `M${line.map(([x, y]) => `${x} ${y}`).join("L")}`;
}

function mix(hex, pct) {
  // Approximate color-mix with the ground for the poster's flat fills.
  const n = parseInt(hex.slice(1), 16);
  const g = parseInt(POSTER_PALETTE.ground.slice(1), 16);
  const c = (shift) => Math.round((n >> shift) & 0xff);
  const b = (shift) => Math.round((g >> shift) & 0xff);
  const blend = (c1, c2) => Math.round(c1 * pct + c2 * (1 - pct));
  return `rgb(${blend(c(16), b(16))} ${blend(c(8), b(8))} ${blend(c(0), b(0))})`;
}

function poster(map) {
  const { minX, minY, maxX, maxY } = map.bounds;
  const pad = 40;
  const w = maxX - minX + pad * 2;
  const h = maxY - minY + pad * 2;
  const ground = POSTER_PALETTE.ground;
  const ink = POSTER_PALETTE.ink;
  const fill = (hex, pct) => mix(hex, pct);

  const layers = [];
  for (const ring of map.layers.water) layers.push(`<path d="${ringPath(ring)}" fill="${fill(POSTER_PALETTE.accent2, 0.24)}"/>`);
  for (const ring of map.layers.green) layers.push(`<path d="${ringPath(ring)}" fill="${fill(POSTER_PALETTE.accent, 0.12)}"/>`);
  for (const ring of map.layers.building) layers.push(`<path d="${ringPath(ring)}" fill="${fill(ink, 0.09)}" stroke="${fill(ink, 0.2)}" stroke-width="0.5"/>`);
  for (const line of map.layers.rail) layers.push(`<path d="${linePath(line)}" fill="none" stroke="${fill(ink, 0.3)}" stroke-width="1.5" stroke-dasharray="6 6"/>`);
  for (const tier of ["4", "3", "2", "1"]) {
    const width = { 1: 3.5, 2: 2.5, 3: 1.6, 4: 1 }[tier];
    const alpha = { 1: 0.62, 2: 0.44, 3: 0.28, 4: 0.16 }[tier];
    for (const line of map.layers.road[tier] ?? []) {
      layers.push(`<path d="${linePath(line)}" fill="none" stroke="${fill(ink, alpha)}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX - pad} ${minY - pad} ${w} ${h}" width="${Math.round(w * 2)}" height="${Math.round(h * 2)}">
  <title>${preset.label}</title>
  <rect x="${minX - pad}" y="${minY - pad}" width="${w}" height="${h}" fill="${ground}"/>
${layers.map((l) => "  " + l).join("\n")}
</svg>
`;
}

/* --------------------------------- run --------------------------------- */

console.log(`gen-map — ${preset.label} @ ${lat}, ${lon} (±${radius} m)`);
const elements = await fetchOverpass(QUERY);
const map = build(elements);

const counts = Object.fromEntries(
  Object.entries(map.layers).map(([k, v]) => [k, Array.isArray(v) ? v.length : Object.values(v).flat().length]),
);

mkdirSync(outDir, { recursive: true });
const jsonPath = join(outDir, `${fileBase}.json`);
const json = JSON.stringify(map);
writeFileSync(jsonPath, json + "\n");
console.log(`  wrote ${jsonPath} (${(json.length / 1024).toFixed(1)} KB)`);
console.log(`  layers`, counts);
console.log(
  `  bounds ${map.bounds.minX},${map.bounds.minY} → ${map.bounds.maxX},${map.bounds.maxY} m`,
);

if (writePoster) {
  const svgPath = join(outDir, `${fileBase}.svg`);
  writeFileSync(svgPath, poster(map));
  console.log(`  wrote ${svgPath}`);
}

if (json.length > 400_000) {
  console.warn(
    "  warning: basemap is large. Lower --radius or raise --tolerance before committing.",
  );
}
