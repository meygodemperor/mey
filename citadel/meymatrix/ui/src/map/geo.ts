/**
 * geo — pure local-map maths. No React, no DOM, no network.
 *
 * World space is a local equirectangular projection in metres around the
 * basemap centre: x east, y south. That is exact enough for a venue (sub-km)
 * and makes every camera number human-readable. `scripts/gen-map.mjs`
 * implements the identical formula, so committed JSON and runtime agree.
 */
import type { MeyMapBounds, MeyMapCamera, MeyMapLine, MeyMapRing } from "./types";

const EARTH_R = 6_378_137;
const DEG = Math.PI / 180;

export interface MeyMapCentre {
  lat: number;
  lon: number;
}

/** WGS84 → local metres. */
export function meyMapProject(lat: number, lon: number, centre: MeyMapCentre): [number, number] {
  const x = EARTH_R * (lon - centre.lon) * DEG * Math.cos(centre.lat * DEG);
  const y = -EARTH_R * (lat - centre.lat) * DEG;
  return [x, y];
}

/** Local metres → WGS84. */
export function meyMapUnproject(x: number, y: number, centre: MeyMapCentre): [number, number] {
  const lat = centre.lat - y / (EARTH_R * DEG);
  const lon = centre.lon + x / (EARTH_R * DEG * Math.cos(centre.lat * DEG));
  return [lat, lon];
}

/** World-space extent of any number of rings/lines. */
export function meyMapBounds(
  ...groups: (MeyMapRing | MeyMapLine | undefined)[]
): MeyMapBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const group of groups) {
    for (const [x, y] of group ?? []) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

/** Grow/shrink a bounds by `pad` metres on every side. */
export function meyMapPadBounds(b: MeyMapBounds, pad: number): MeyMapBounds {
  return { minX: b.minX - pad, minY: b.minY - pad, maxX: b.maxX + pad, maxY: b.maxY + pad };
}

/**
 * Grow a bounds symmetrically to at least `minW` × `minH`. For a point
 * cluster (or single point) meyMapFitCamera's metre padding is meaningless:
 * the span is ~0, so the fitted camera zooms to a few metres of ground and
 * the cluster renders as one smear. A 1 km minimum span keeps context.
 */
export function meyMapExpandMinSpan(b: MeyMapBounds, minW = 1000, minH = 1000): MeyMapBounds {
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const w = Math.max(b.maxX - b.minX, minW);
  const h = Math.max(b.maxY - b.minY, minH);
  return { minX: cx - w / 2, minY: cy - h / 2, maxX: cx + w / 2, maxY: cy + h / 2 };
}

/** Camera that frames a bounds at `zoom` = 1, honouring the viewport aspect. */
export function meyMapFitCamera(
  b: MeyMapBounds,
  aspect: number,
  padding = 40,
  zoom = 1,
): MeyMapCamera {
  const padded = meyMapPadBounds(b, padding);
  const bw = Math.max(padded.maxX - padded.minX, 1);
  const bh = Math.max(padded.maxY - padded.minY, 1);
  const w = Math.max(bw, bh * aspect) / Math.max(zoom, 0.01);
  const h = w / aspect;
  return {
    x: (padded.minX + padded.maxX) / 2 - w / 2,
    y: (padded.minY + padded.maxY) / 2 - h / 2,
    w,
  };
}

/** Camera width limits, expressed as zoom multipliers of the fit width. */
export function meyMapClampWidth(w: number, fitWidth: number, minZoom: number, maxZoom: number): number {
  const lower = fitWidth / Math.max(maxZoom, 0.01);
  const upper = fitWidth / Math.max(minZoom, 0.01);
  return Math.min(Math.max(w, Math.min(lower, upper)), Math.max(lower, upper));
}

/** Zoom the camera by `factor` about a world focal point (keeps it fixed). */
export function meyMapZoomAt(
  cam: MeyMapCamera,
  factor: number,
  fx: number,
  fy: number,
  aspect: number,
  fitWidth: number,
  minZoom: number,
  maxZoom: number,
): MeyMapCamera {
  const nextW = meyMapClampWidth(cam.w / Math.max(factor, 0.01), fitWidth, minZoom, maxZoom);
  const h = cam.w / aspect;
  const nextH = nextW / aspect;
  const ratio = nextW / cam.w;
  return {
    x: fx - (fx - cam.x) * ratio,
    y: fy - (fy - cam.y) * (nextH / h),
    w: nextW,
  };
}

/** Keep the camera centre inside `b` (plus a margin of half a viewport). */
export function meyMapClampCamera(cam: MeyMapCamera, b: MeyMapBounds, aspect: number): MeyMapCamera {
  const h = cam.w / aspect;
  const marginX = cam.w * 0.5;
  const marginY = h * 0.5;
  const cx = Math.min(Math.max(cam.x + cam.w / 2, b.minX - marginX), b.maxX + marginX);
  const cy = Math.min(Math.max(cam.y + h / 2, b.minY - marginY), b.maxY + marginY);
  return { x: cx - cam.w / 2, y: cy - h / 2, w: cam.w };
}

/** World point → screen pixel offset, for hit-testing and label layout. */
export function meyMapToScreen(
  cam: MeyMapCamera,
  _aspect: number,
  px: number,
  py: number,
  widthPx: number,
): [number, number] {
  const scale = widthPx / cam.w;
  return [(px - cam.x) * scale, (py - cam.y) * scale];
}

/** Square distance — cheaper comparisons in hit-tests. */
export function meyMapDist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/** Even-odd point-in-ring test in world space. */
export function meyMapPointInRing(x: number, y: number, ring: MeyMapRing): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Area-weighted centroid of a ring's vertices (good enough for labels). */
export function meyMapRingCentre(ring: MeyMapRing): [number, number] {
  if (!ring.length) return [0, 0];
  let sx = 0;
  let sy = 0;
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    a += cross;
    sx += (ring[j][0] + ring[i][0]) * cross;
    sy += (ring[j][1] + ring[i][1]) * cross;
  }
  if (Math.abs(a) < 1e-9) {
    const n = ring.length;
    return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
  }
  return [sx / (3 * a), sy / (3 * a)];
}

/** Centroid of a point cloud (basemap-less fit / focus). */
export function meyMapCentreOf(lines: MeyMapLine[]): [number, number] {
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (const line of lines) {
    for (const [x, y] of line) {
      sx += x;
      sy += y;
      n++;
    }
  }
  return n ? [sx / n, sy / n] : [0, 0];
}

/** SVG path for a closed ring. */
export function meyMapRingPath(ring: MeyMapRing): string {
  if (ring.length < 3) return "";
  return `M${ring.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}Z`;
}

/** SVG path for an open line. */
export function meyMapLinePath(line: MeyMapLine): string {
  if (line.length < 2) return "";
  return `M${line.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}`;
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Douglas–Peucker line simplification (keeps both endpoints). */
export function meyMapSimplify(line: MeyMapLine, tolerance: number): MeyMapLine {
  if (line.length <= 2) return line.slice();
  const sqTol = tolerance * tolerance;
  const keep = new Array<boolean>(line.length).fill(false);
  keep[0] = true;
  keep[line.length - 1] = true;
  const stack: [number, number][] = [[0, line.length - 1]];

  while (stack.length) {
    const [start, end] = stack.pop()!;
    let maxDist = 0;
    let index = -1;
    const [ax, ay] = line[start];
    const [bx, by] = line[end];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    for (let i = start + 1; i < end; i++) {
      const [px, py] = line[i];
      let d2: number;
      if (len2 === 0) {
        d2 = meyMapDist2(px, py, ax, ay);
      } else {
        const t = ((px - ax) * dx + (py - ay) * dy) / len2;
        const clamped = Math.max(0, Math.min(1, t));
        d2 = meyMapDist2(px, py, ax + clamped * dx, ay + clamped * dy);
      }
      if (d2 > maxDist) {
        maxDist = d2;
        index = i;
      }
    }
    if (maxDist > sqTol && index > 0) {
      keep[index] = true;
      stack.push([start, index], [index, end]);
    }
  }

  return line.filter((_, i) => keep[i]);
}
