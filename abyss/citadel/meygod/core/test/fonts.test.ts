import { describe, it, expect } from "vitest";
import { meyFontLoadPlan } from "../src/fonts/plan";
import { MEY_FONT_REGISTRY, meyFont } from "../src/fonts/registry";
import { BUILTIN_BRANDS } from "../src/brands";

describe("font registry (Layer A contract)", () => {
  it("every registry face carries a --font-load-* var", () => {
    for (const face of MEY_FONT_REGISTRY) {
      expect(face.cssVar, face.key).toMatch(/^var\(--font-load-/);
    }
  });

  it("keys are unique", () => {
    const keys = MEY_FONT_REGISTRY.map((f) => f.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("meyFont resolves a key and misses cleanly", () => {
    expect(meyFont("oswald")?.label).toBe("Oswald");
    expect(meyFont("nope")).toBeUndefined();
  });
});

describe("font load plan (pruning contract)", () => {
  it("returns a minimal set for every brand, never the whole catalog", () => {
    for (const brand of Object.values(BUILTIN_BRANDS)) {
      const plan = meyFontLoadPlan(brand.name);
      expect(plan.keys.length, brand.name).toBeLessThan(MEY_FONT_REGISTRY.length);
      for (const key of plan.keys) expect(meyFont(key), key).toBeTruthy();
    }
  });

  it("every planned key is a registry face", () => {
    const plan = meyFontLoadPlan("meygod");
    expect(plan.keys.length).toBeGreaterThan(0);
    for (const key of plan.keys) expect(meyFont(key), key).toBeTruthy();
  });
});
