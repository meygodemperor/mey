import { describe, expect, it } from "vitest";
import {
  cameraFitZ,
  FILL,
  SIGIL_BOUNDS,
  SIGIL_BOX_H,
  SIDE_PAD,
  solveScale,
  STACK_PER_S,
  TITLE_OVERLAP,
  V_PAD,
  vigilLayout,
} from "../src/vigil/layout";

/** Every viewport size The Vigil must render correctly on. */
const VIEWPORTS = [
  { name: "1080p TV", w: 1920, h: 1080 },
  { name: "laptop", w: 1366, h: 768 },
  { name: "phone landscape", w: 800, h: 360 },
  { name: "phone portrait", w: 390, h: 844 },
  { name: "ultrawide TV", w: 3840, h: 1080 },
  { name: "4K TV", w: 2560, h: 1440 },
  { name: "small tablet", w: 1024, h: 768 },
  { name: "tiny window", w: 480, h: 320 },
];

describe("solveScale", () => {
  it("fits the estimated stack within the viewport at every supported size", () => {
    for (const { name, w, h } of VIEWPORTS) {
      const S = solveScale(w, h);
      expect(S, name).toBeGreaterThan(0);
      // Never wider than the side budget.
      expect(S, name).toBeLessThanOrEqual(SIDE_PAD * w + 1e-6);
      // Estimated stack height must fit within the vertical budget.
      expect(S * STACK_PER_S, name).toBeLessThanOrEqual(V_PAD * h + 1e-6);
    }
  });

  it("keeps text legible on every supported size (min font floors)", () => {
    for (const { name, w, h } of VIEWPORTS) {
      const L = vigilLayout(solveScale(w, h));
      expect(L.titleFont, name).toBeGreaterThanOrEqual(24);
      expect(L.cdFont, name).toBeGreaterThanOrEqual(20);
      expect(L.tagFont, name).toBeGreaterThanOrEqual(6);
    }
  });

  it("is deterministic and monotonic", () => {
    expect(solveScale(1920, 1080)).toBe(solveScale(1920, 1080));
    expect(solveScale(3840, 2160)).toBeGreaterThan(solveScale(1920, 1080));
  });
});

describe("vigilLayout overlap boxes", () => {
  it("title overlaps the sigil box by exactly TITLE_OVERLAP of the box height", () => {
    const S = 500;
    const L = vigilLayout(S);
    expect(L.sigilBox.height).toBeCloseTo(S * SIGIL_BOX_H, 6);
    expect(L.titleOverlap).toBeCloseTo(L.sigilBox.height * TITLE_OVERLAP, 6);
  });

  it("every dimension is a linear function of S (scale invariance)", () => {
    const a = vigilLayout(400);
    const b = vigilLayout(800);
    expect(b.sigilBox.width).toBeCloseTo(2 * a.sigilBox.width, 6);
    expect(b.sigilBox.height).toBeCloseTo(2 * a.sigilBox.height, 6);
    expect(b.titleFont).toBeCloseTo(2 * a.titleFont, 6);
    expect(b.cdFont).toBeCloseTo(2 * a.cdFont, 6);
    expect(b.titleOverlap).toBeCloseTo(2 * a.titleOverlap, 6);
  });
});

describe("camera fit", () => {
  it("places the sigil at exactly FILL of the frame height", () => {
    const z = cameraFitZ(36);
    const halfVisible = z * Math.tan((36 / 2) * (Math.PI / 180));
    const halfSigil = SIGIL_BOUNDS.height / 2;
    expect(halfVisible).toBeCloseTo(halfSigil / FILL, 5);
  });

  it("keeps a coherent frame: box aspect matches sigil aspect", () => {
    expect(SIGIL_BOUNDS.aspect).toBeCloseTo(SIGIL_BOUNDS.width / SIGIL_BOUNDS.height, 9);
  });
});
