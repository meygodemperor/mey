import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { PIECES } from "@/lib/pieces";
import { buildCatalog } from "../catalog";
import { rankParts } from "../match";
import { earFinGeometry, finBladeGeometry } from "../sculpt";

/**
 * Round-2 generation-gap systems: fin blades (ears/gauntlets),
 * matcher coverage for the gap recipes, recipe registration.
 * Geometry bounds are the contract (tapered pointed fins, not
 * prisms): height/length reach the spec, thickness stays thin.
 */
function bounds(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  return {
    x: b.max.x - b.min.x,
    y: b.max.y - b.min.y,
    z: b.max.z - b.min.z,
    minY: b.min.y,
    count: geo.getAttribute("position").count,
  };
}

describe("round-2 fin systems", () => {
  it("ear fin: tall pointed fin, thin side-to-side", () => {
    const b = bounds(earFinGeometry(0.125, 0.052, 0.02));
    expect(b.count).toBeGreaterThan(50);
    expect(b.y).toBeGreaterThan(0.1);
    expect(b.x).toBeLessThan(0.03);
    expect(b.z).toBeGreaterThan(0.035);
  });

  it("fin blade: extends +X with pinched tip chord", () => {
    const b = bounds(finBladeGeometry(0.062, 0.052, 0.009));
    expect(b.count).toBeGreaterThan(50);
    expect(b.x).toBeGreaterThan(0.05);
    expect(b.z).toBeLessThan(0.02);
    expect(b.y).toBeGreaterThan(0.03);
  });

  it("matcher now covers the loop-1 gaps (cowl ears / fins / bat)", () => {
    const catalog = buildCatalog(PIECES);
    const ids = (q: Parameters<typeof rankParts>[1]) =>
      rankParts(catalog, q).map((r) => r.entry.id);
    expect(ids({ slot: "mask", text: "cowl ears" })).toContain("mask-cowl");
    expect(ids({ slot: "gloves", text: "fin gauntlets" })).toContain("gauntlet-fins");
    expect(ids({ slot: "emblem", text: "bat" })).toContain("emblem-bat");
    expect(ids({ slot: "boots", text: "armored knee" })).toContain("boots-armored");
    expect(ids({ slot: "suit", text: "armored bodysuit" })).toContain("suit-armored");
  });

  it("new recipes are registered with wearable kinds", () => {
    const byId = new Map(PIECES.map((p) => [p.id, p]));
    expect(byId.get("mask-cowl")?.kind).toBe("cowl");
    expect(byId.get("gauntlet-fins")?.kind).toBe("gauntlet");
    expect(byId.get("boots-armored")?.kind).toBe("boot");
    expect(byId.get("emblem-bat")?.params?.shape).toBe("bat");
    expect(byId.get("suit-armored")?.params?.armor).toBe(1);
  });
});
