import { describe, expect, it } from "vitest";
import { hashElement } from "../src/eye/gaze";
import { ELEMENTS } from "../src/elements";

describe("hashElement", () => {
  it("is deterministic in [0, 1)", () => {
    for (const e of ELEMENTS) {
      const h = hashElement(e.id);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(1);
      expect(hashElement(e.id)).toBe(h);
    }
  });

  it("spreads the twelve elements across the blink cycle", () => {
    const phases = new Set(ELEMENTS.map((e) => Math.floor(hashElement(e.id) * 46)));
    // 46 buckets (0.1s steps of the 4.6s loop) — expect no mass collision
    expect(phases.size).toBeGreaterThan(6);
  });
});
