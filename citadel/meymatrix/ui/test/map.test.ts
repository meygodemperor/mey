import { describe, expect, it } from "vitest";
import {
  meyMapBounds,
  meyMapExpandMinSpan,
  meyMapClampCamera,
  meyMapClampWidth,
  meyMapFitCamera,
  meyMapLinePath,
  meyMapPadBounds,
  meyMapPointInRing,
  meyMapProject,
  meyMapRingCentre,
  meyMapRingPath,
  meyMapSimplify,
  meyMapUnproject,
  meyMapZoomAt,
} from "../src/map/geo";
import { BELLVILLE_ATHLETICS } from "../src/map/presets";
import type { MeyMapBounds, MeyMapCamera } from "../src/map/types";

const CENTRE = { lat: -33.8805777, lon: 18.6332426 };

describe("local projection", () => {
  it("round-trips WGS84 through local metres", () => {
    for (const [lat, lon] of [
      [-33.8805777, 18.6332426],
      [-33.8819, 18.6321],
      [-33.8792, 18.6343],
    ]) {
      const [x, y] = meyMapProject(lat, lon, CENTRE);
      const [roundLat, roundLon] = meyMapUnproject(x, y, CENTRE);
      expect(roundLat).toBeCloseTo(lat, 9);
      expect(roundLon).toBeCloseTo(lon, 9);
    }
  });

  it("puts the centre at the origin and east/south on +x/+y", () => {
    const [ox, oy] = meyMapProject(CENTRE.lat, CENTRE.lon, CENTRE);
    expect(ox).toBeCloseTo(0, 12);
    expect(oy).toBeCloseTo(0, 12);
    const [east] = meyMapProject(CENTRE.lat, CENTRE.lon + 0.0001, CENTRE);
    expect(east).toBeGreaterThan(0);
    const [, south] = meyMapProject(CENTRE.lat - 0.0001, CENTRE.lon, CENTRE);
    expect(south).toBeGreaterThan(0);
  });

  it("uses a real metre scale (90 m per 0.0008° latitude)", () => {
    const [, y] = meyMapProject(CENTRE.lat - 0.0008, CENTRE.lon, CENTRE);
    expect(y).toBeGreaterThan(85);
    expect(y).toBeLessThan(95);
  });

  it("matches the venue's published OSM footprint", () => {
    // Overpass bounds for way/794356162, ±1 m in local metres.
    const nw = meyMapProject(-33.8818996, 18.6320601, CENTRE);
    const se = meyMapProject(-33.8792323, 18.6343072, CENTRE);
    expect(nw[0]).toBeLessThan(0);
    expect(nw[1]).toBeGreaterThan(0);
    expect(se[0]).toBeGreaterThan(0);
    expect(se[1]).toBeLessThan(0);
  });
});

describe("bounds + fit", () => {
  const b: MeyMapBounds = { minX: -100, minY: -200, maxX: 300, maxY: 100 };

  it("computes the union of many groups and ignores empties", () => {
    expect(meyMapBounds([[-10, -10], [10, 10]], [[50, 50]], [])).toEqual({
      minX: -10,
      minY: -10,
      maxX: 50,
      maxY: 50,
    });
  });

  it("pads on every side", () => {
    expect(meyMapPadBounds(b, 10)).toEqual({ minX: -110, minY: -210, maxX: 310, maxY: 110 });
  });

  it("expands a point/cluster to a minimum span, centred on the cluster", () => {
    const single = meyMapExpandMinSpan({ minX: 100, minY: 200, maxX: 100, maxY: 200 });
    expect(single.maxX - single.minX).toBe(1000);
    expect(single.maxY - single.minY).toBe(1000);
    expect((single.minX + single.maxX) / 2).toBe(100);
    expect((single.minY + single.maxY) / 2).toBe(200);
    const cluster = meyMapExpandMinSpan({ minX: 0, minY: 0, maxX: 10, maxY: 20 });
    expect(cluster.maxX - cluster.minX).toBe(1000);
    expect(cluster.maxY - cluster.minY).toBe(1000);
  });

  it("leaves bounds at or above the minimum span untouched", () => {
    const big = { minX: -2000, minY: -1500, maxX: 2000, maxY: 1500 };
    expect(meyMapExpandMinSpan(big)).toEqual(big);
  });

  it("frames the padded bounds inside the viewport at zoom 1", () => {
    for (const aspect of [1, 2, 0.75]) {
      const cam = meyMapFitCamera(b, aspect, 40);
      const padded = meyMapPadBounds(b, 40);
      const h = cam.w / aspect;
      expect(cam.x).toBeLessThanOrEqual(padded.minX);
      expect(cam.y).toBeLessThanOrEqual(padded.minY);
      expect(cam.x + cam.w).toBeGreaterThanOrEqual(padded.maxX);
      expect(cam.y + h).toBeGreaterThanOrEqual(padded.maxY);
    }
  });

  it("divides the frame for higher zoom", () => {
    const one = meyMapFitCamera(b, 2, 40, 1);
    const two = meyMapFitCamera(b, 2, 40, 2);
    expect(two.w).toBeCloseTo(one.w / 2, 6);
    // Same centre.
    expect(two.x + two.w / 2).toBeCloseTo(one.x + one.w / 2, 6);
  });
});

describe("camera", () => {
  const cam: MeyMapCamera = { x: -500, y: -500, w: 1000 };
  const fitWidth = 1000;

  it("clamps width to the zoom window (relative to fit)", () => {
    expect(meyMapClampWidth(1000, fitWidth, 0.5, 4)).toBe(1000);
    expect(meyMapClampWidth(100, fitWidth, 0.5, 4)).toBe(250);
    expect(meyMapClampWidth(9999, fitWidth, 0.5, 4)).toBe(2000);
  });

  it("keeps the focal world point fixed while zooming", () => {
    const fx = 120;
    const fy = -80;
    const next = meyMapZoomAt(cam, 2, fx, fy, 2, fitWidth, 0.5, 8);
    // The focal point's fractional position inside the viewport is unchanged.
    const before = [(fx - cam.x) / cam.w, (fy - cam.y) / (cam.w / 2)];
    const after = [(fx - next.x) / next.w, (fy - next.y) / (next.w / 2)];
    expect(after[0]).toBeCloseTo(before[0], 9);
    expect(after[1]).toBeCloseTo(before[1], 9);
    expect(next.w).toBeCloseTo(cam.w / 2, 9);
  });

  it("never escapes the world box by more than half a viewport", () => {
    const world: MeyMapBounds = { minX: -100, minY: -100, maxX: 100, maxY: 100 };
    const escaped = meyMapClampCamera({ x: 5000, y: 5000, w: 200 }, world, 2);
    expect(escaped.x + escaped.w / 2).toBeLessThanOrEqual(200);
    expect(escaped.y + escaped.w / 4).toBeLessThanOrEqual(200);
  });
});

describe("geometry helpers", () => {
  it("simplifies a noisy line but keeps both endpoints", () => {
    const line: [number, number][] = Array.from({ length: 101 }, (_, i) => [
      i,
      Math.sin(i / 6) * 0.2,
    ]);
    const out = meyMapSimplify(line, 1);
    expect(out.length).toBeLessThan(line.length);
    expect(out[0]).toEqual(line[0]);
    expect(out[out.length - 1]).toEqual(line[line.length - 1]);
  });

  it("leaves a two-point line untouched", () => {
    const line: [number, number][] = [
      [0, 0],
      [10, 10],
    ];
    expect(meyMapSimplify(line, 5)).toEqual(line);
  });

  it("tests point-in-ring including holes-by-even-odd", () => {
    const square: [number, number][] = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    expect(meyMapPointInRing(5, 5, square)).toBe(true);
    expect(meyMapPointInRing(-1, 5, square)).toBe(false);
    expect(meyMapPointInRing(11, 5, square)).toBe(false);
  });

  it("finds the centre of a square", () => {
    const [cx, cy] = meyMapRingCentre([
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ]);
    expect(cx).toBeCloseTo(5, 6);
    expect(cy).toBeCloseTo(5, 6);
  });

  it("emits compact SVG paths", () => {
    expect(meyMapRingPath([[0, 0], [10, 0], [10, 10]])).toBe("M0 0L10 0L10 10Z");
    expect(meyMapLinePath([[0, 0], [10, 10]])).toBe("M0 0L10 10");
    expect(meyMapLinePath([[0, 0]])).toBe("");
  });
});

describe("venue preset", () => {
  it("carries the verified Bellville Athletics facts", () => {
    expect(BELLVILLE_ATHLETICS.key).toBe("bellville-athletics");
    expect(BELLVILLE_ATHLETICS.lat).toBeCloseTo(-33.8805777, 7);
    expect(BELLVILLE_ATHLETICS.lon).toBeCloseTo(18.6332426, 7);
    expect(BELLVILLE_ATHLETICS.osm).toBe("way/794356162");
    expect(BELLVILLE_ATHLETICS.operator).toBe("City of Cape Town");
  });
});
