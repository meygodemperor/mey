import { describe, expect, it } from "vitest";
import {
  carouselSlots,
  resolveCarouselElements,
  teleportJumps,
  wrapIndex,
} from "../src/carousel";
import { GATEWAY_ELEMENTS } from "../src/gateway";

describe("resolveCarouselElements", () => {
  it("resolves the sun preset in ring order, center enthroned first", () => {
    expect(resolveCarouselElements({ origin: "sun" })).toEqual([
      "sun", "sky", "air", "water", "abyss", "earth", "fire",
    ]);
  });

  it("resolves the lightning preset in ring order", () => {
    expect(resolveCarouselElements({ origin: "lightning" })).toEqual([
      "lightning", "sky", "shadow", "tree", "abyss", "cross", "wheel",
    ]);
  });

  it("resolves the gateway origin to every gateway seat in mandala order", () => {
    const els = resolveCarouselElements({ origin: "gateway" });
    expect(els).toEqual(GATEWAY_ELEMENTS);
    expect(els).not.toContain("style");
    expect(els[0]).toBe("wheel");
    expect(els.slice(-2)).toEqual(["sun", "lightning"]);
  });

  it("defaults to the sun preset", () => {
    expect(resolveCarouselElements({})).toEqual(resolveCarouselElements({ origin: "sun" }));
  });

  it("explicit elements win over presets", () => {
    expect(
      resolveCarouselElements({ origin: "sun", elements: ["fire", "water"] }),
    ).toEqual(["fire", "water"]);
  });

  it("null origin without elements throws", () => {
    expect(() => resolveCarouselElements({ origin: null })).toThrow(
      "MeyAxialCarousel: origin is null",
    );
  });
});

describe("carouselSlots", () => {
  it("centers the selection with even ±3 sides for seven", () => {
    expect(carouselSlots(7, 3)).toEqual([-3, -2, -1, 0, 1, 2, 3]);
  });

  it("wraps distances at the ends", () => {
    expect(carouselSlots(7, 0)).toEqual([0, 1, 2, 3, -3, -2, -1]);
    expect(carouselSlots(7, 6)).toEqual([1, 2, 3, -3, -2, -1, 0]);
  });

  it("stays within ±floor(n/2) for other counts", () => {
    expect(carouselSlots(5, 0)).toEqual([0, 1, 2, -2, -1]);
    const slots = carouselSlots(9, 4);
    expect(Math.max(...slots.map(Math.abs))).toBe(4);
  });
});

describe("wrapIndex", () => {
  it("wraps both directions", () => {
    expect(wrapIndex(7, 7)).toBe(0);
    expect(wrapIndex(7, -1)).toBe(6);
    expect(wrapIndex(7, 3)).toBe(3);
  });
});

describe("teleportJumps", () => {
  it("teleports only the antipode on a single wrap step", () => {
    // selected 6 → 0: item 3 swings -3 → +3 across the loop point
    expect(teleportJumps(7, carouselSlots(7, 6), 0, 6)).toEqual(new Set([3]));
  });

  it("teleports exiting items on multi-slot commits, glides the rest", () => {
    // selected 0 → 2: items 4, 5 leave left and re-enter right
    expect(teleportJumps(7, carouselSlots(7, 0), 2, 0)).toEqual(new Set([4, 5]));
  });

  it("glides everything through for small sets", () => {
    // n=5: the wrap crosser passes behind center instead of popping
    expect(teleportJumps(5, carouselSlots(5, 0), 1, 0)).toEqual(new Set());
  });

  it("never teleports a no-op", () => {
    expect(teleportJumps(7, carouselSlots(7, 2), 2, 2)).toEqual(new Set());
  });
});
