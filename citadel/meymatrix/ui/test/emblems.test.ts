import { describe, expect, it } from "vitest";
import { ELEMENTS, elementMeta } from "../src/elements";
import { EMBLEMS, EMBLEM_EYE_WIDTH, viewportForEye } from "../src/emblems";

describe("EMBLEMS", () => {
  it("covers exactly the twelve elements", () => {
    expect(Object.keys(EMBLEMS).sort()).toEqual(ELEMENTS.map((e) => e.id).sort());
  });

  it("shares one identical master eye and pupil everywhere", () => {
    const specs = Object.values(EMBLEMS);
    expect(new Set(specs.map((s) => s.eye)).size).toBe(1);
    for (const s of specs) {
      expect(s.pupil).toEqual({ cx: 0, cy: 0, r: 49.352 });
    }
  });

  it("accents resolve from the hand-authored elements table", () => {
    for (const e of ELEMENTS) {
      expect(EMBLEMS[e.id].accent).toBe(elementMeta(e.id).accent);
    }
  });

  it("all twelve share one pupil-centered viewBox", () => {
    const boxes = new Set(Object.values(EMBLEMS).map((s) => s.viewBox));
    expect(boxes.size).toBe(1);
    const [x, y, w, h] = [...boxes][0].split(" ").map(Number);
    expect([x, y, w, h].every(Number.isFinite)).toBe(true);
    expect(w).toBeGreaterThan(0);
    expect(h).toBeGreaterThan(0);
    // pupil rest center == canvas center (serialization rounding tolerance)
    expect(Math.abs(x + w / 2)).toBeLessThan(0.01);
    expect(Math.abs(y + h / 2)).toBeLessThan(0.01);
  });

  it("size means eye width: every element renders the same eye px", () => {
    expect(EMBLEM_EYE_WIDTH).toBe(222);
    for (const s of Object.values(EMBLEMS)) {
      const vbw = Number(s.viewBox.split(" ")[2]);
      for (const eyePx of [64, 140, 222, 500]) {
        const width = viewportForEye(s.viewBox, eyePx);
        // rendered eye px round-trips exactly
        expect(width * (EMBLEM_EYE_WIDTH / vbw)).toBeCloseTo(eyePx, 9);
        // rendered pupil px is uniform too
        expect(s.pupil.r * (width / vbw)).toBeCloseTo(eyePx * (49.352 / 222), 9);
      }
    }
  });

  it("shape paths are non-trivial closed geometry", () => {
    for (const s of Object.values(EMBLEMS)) {
      expect(s.shape.length).toBeGreaterThan(100);
      expect(s.shape).toMatch(/^M /);
      expect(s.eye.length).toBeGreaterThan(100);
    }
  });
});
