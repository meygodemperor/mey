import { describe, expect, it } from "vitest";
import {
  chaikinSmoothPoints,
  parsePolygonPath,
  smoothEmblemPath,
} from "../emblem-path";

/**
 * Chaikin emblem smoothing (round-2 system review): bat-decal
 * angularity fix. Contract: legacy string untouched at 0 passes;
 * smoothing keeps the mark's bbox and centroid while doubling
 * points per pass. nextgen-2 T1.6: curve/arc paths (previously
 * pass-through) are resampled then smoothed — updated below.
 */
const BAT_LIKE =
  "M2 26.5 L9 21.5 L16 19.5 L25.5 13.8 L32 16.4 L38.5 13.8 L48 19.5 L62 26.5 L53 30 L42.5 41 L32 35.5 L21.5 41 L11 30 Z";

function bbox(pts: { x: number; y: number }[]) {
  return {
    minX: Math.min(...pts.map((p) => p.x)),
    maxX: Math.max(...pts.map((p) => p.x)),
    minY: Math.min(...pts.map((p) => p.y)),
    maxY: Math.max(...pts.map((p) => p.y)),
  };
}

describe("emblem path smoothing", () => {
  it("0 iterations is byte-identical legacy", () => {
    expect(smoothEmblemPath(BAT_LIKE, 0)).toBe(BAT_LIKE);
  });

  it("non-polygon (curve) paths resample + smooth (nextgen-2 T1.6)", () => {
    const eye = "M2 32 Q32 4 62 32 Q32 60 2 32 Z";
    expect(parsePolygonPath(eye)).toBeNull();
    const smoothed = smoothEmblemPath(eye, 2);
    expect(smoothed).not.toBe(eye);
    expect(smoothed.startsWith("M")).toBe(true);
    expect(smoothed.endsWith("Z")).toBe(true);
    // still a plain polygon that re-parses, with many more points
    const pts = parsePolygonPath(smoothed)!;
    expect(pts).not.toBeNull();
    expect(pts.length).toBeGreaterThan(40);
    // bbox of the eye outline preserved (x 2..62, y 18..46 approx)
    const b = bbox(pts);
    expect(b.minX).toBeGreaterThan(1);
    expect(b.maxX).toBeLessThan(63);
    expect(b.minY).toBeGreaterThan(15);
    expect(b.maxY).toBeLessThan(49);
  });

  it("2 passes: point count ×4, bbox + centroid preserved", () => {
    const orig = parsePolygonPath(BAT_LIKE)!;
    const smooth = chaikinSmoothPoints(orig, 2);
    expect(smooth.length).toBe(orig.length * 4);
    const bo = bbox(orig);
    const bs = bbox(smooth);
    expect(Math.abs(bs.minX - bo.minX)).toBeLessThan(2);
    expect(Math.abs(bs.maxX - bo.maxX)).toBeLessThan(2);
    expect(Math.abs(bs.minY - bo.minY)).toBeLessThan(2);
    expect(Math.abs(bs.maxY - bo.maxY)).toBeLessThan(2);
    const centroid = (pts: { x: number; y: number }[]) => ({
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
    });
    const co = centroid(orig);
    const cs = centroid(smooth);
    expect(Math.abs(cs.x - co.x)).toBeLessThan(1.5);
    expect(Math.abs(cs.y - co.y)).toBeLessThan(1.5);
    // smoothed string parses back to the same point count
    const reparsed = parsePolygonPath(smoothEmblemPath(BAT_LIKE, 2))!;
    expect(reparsed.length).toBe(smooth.length);
  });

  it("sharp tips move less than shallow corners (points survive)", () => {
    const orig = parsePolygonPath(BAT_LIKE)!;
    const one = chaikinSmoothPoints(orig, 1);
    const distTo = (smooth: { x: number; y: number }[], p: { x: number; y: number }) =>
      Math.min(...smooth.map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
    // wingtip (2,26.5) is a pointed corner (~66°); the centre
    // notch (32,16.4) is wide (~130°). Selective cutting must
    // move the tip less than uniform Chaikin (sharpCut=0.25
    // everywhere) does, and less than it moves the wide corner.
    const tip = { x: 2, y: 26.5 };
    const wide = { x: 32, y: 16.4 };
    const uniform = chaikinSmoothPoints(orig, 1, 0, 0.25);
    expect(distTo(one, tip)).toBeLessThan(distTo(uniform, tip));
    expect(distTo(one, tip)).toBeLessThan(distTo(one, wide));
  });
});
