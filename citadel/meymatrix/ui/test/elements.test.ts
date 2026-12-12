import { describe, expect, it } from "vitest";
import { ELEMENTS, elementMeta, isMeyCoreElement, isMeyElement, type MeyCoreElement, type MeyElement } from "../src/elements";

describe("ELEMENTS", () => {
  it("holds every element exactly once", () => {
    const ids = ELEMENTS.map((e) => e.id);
    expect(ids).toHaveLength(19);
    expect(new Set(ids).size).toBe(19);
    const expected: MeyElement[] = [
      "fire", "earth", "water", "air", "sun", "abyss",
      "sky", "shadow", "cross", "lightning", "tree", "wheel", "style", "delta", "halo", "ember", "orbit", "burst", "quill",
    ];
    expect([...ids].sort()).toEqual([...expected].sort());
  });

  it("accents are valid opaque hex colors", () => {
    for (const e of ELEMENTS) {
      expect(e.accent).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(e.label.length).toBeGreaterThan(0);
    }
  });

  it("lightning wears the gold, not the abyss pink", () => {
    expect(elementMeta("lightning").accent).toBe("#f9c440");
    expect(elementMeta("abyss").accent).toBe("#ff0066");
  });

  it("elementMeta throws on unknown ids", () => {
    expect(() => elementMeta("void" as MeyCoreElement)).toThrow("Unknown MeyElement");
  });

  it("isMeyElement narrows sanely", () => {
    expect(isMeyElement("air")).toBe(true);
    expect(isMeyElement("way")).toBe(true);
    expect(isMeyElement("meybuddy")).toBe(false);
    expect(isMeyElement(undefined)).toBe(false);
    expect(isMeyCoreElement("way")).toBe(false);
    expect(isMeyCoreElement("air")).toBe(true);
  });
});
