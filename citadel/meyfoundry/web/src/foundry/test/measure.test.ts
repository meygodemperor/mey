import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import type { BaseId } from "@/lib/character-types";
import { loadBase, type LoadedBase } from "./helpers";

/**
 * Golden tests — MeasurementPlan + rig ground truth.
 * Documented Node truth (characters/god-emperor/notes.md):
 * 65-bone Quaternius rig; `upperarm_l` rest x +0.212 (screen-right),
 * `upperarm_r` rest x −0.212 (screen-left) on superhero-male.
 * Female values measured from the same GLB family (Phase B probe).
 */

const loaded = new Map<BaseId, LoadedBase>();

beforeAll(async () => {
  for (const id of ["superhero-male", "superhero-female"] as BaseId[]) {
    loaded.set(id, await loadBase(id));
  }
}, 60000);

describe("bone rest positions (documented Node truth)", () => {
  it("male: upperarm_l x=+0.212 (screen-right), upperarm_r x=−0.212 (screen-left)", () => {
    const { plan } = loaded.get("superhero-male")!;
    const l = plan.pos("upperarm_l")!;
    const r = plan.pos("upperarm_r")!;
    expect(l).not.toBeNull();
    expect(r).not.toBeNull();
    expect(l.x).toBeCloseTo(0.212, 3);
    expect(r.x).toBeCloseTo(-0.212, 3);
    expect(l.y).toBeCloseTo(1.4555, 3);
    expect(r.y).toBeCloseTo(1.4555, 3);
    expect(l.z).toBeCloseTo(-0.0654, 3);
    expect(r.z).toBeCloseTo(-0.0654, 3);
  });

  it("female: upperarm_l/r at ±0.1516 (narrower shoulders)", () => {
    const { plan } = loaded.get("superhero-female")!;
    const l = plan.pos("upperarm_l")!;
    const r = plan.pos("upperarm_r")!;
    expect(l.x).toBeCloseTo(0.1516, 3);
    expect(r.x).toBeCloseTo(-0.1516, 3);
    expect(l.y).toBeCloseTo(1.4181, 3);
  });

  it("both bases carry the 65-bone rig", () => {
    expect(loaded.get("superhero-male")!.skeleton.bones).toHaveLength(65);
    expect(loaded.get("superhero-female")!.skeleton.bones).toHaveLength(65);
  });
});

describe("MeasurementPlan build", () => {
  it("male: headScale 0.9922, shoulderWidth 0.4240", () => {
    const { plan } = loaded.get("superhero-male")!;
    expect(plan.headScale).toBeCloseTo(0.9922, 3);
    expect(plan.shoulderWidth).toBeCloseTo(0.4240, 3);
    expect(plan.pos("Head")!.y).toBeCloseTo(1.5998, 3);
    expect(plan.pos("neck_01")!.y).toBeCloseTo(1.5205, 3);
    expect(plan.pos("pelvis")!.y).toBeCloseTo(0.9491, 3);
  });

  it("female: headScale 0.8526, shoulderWidth 0.3032", () => {
    const { plan } = loaded.get("superhero-female")!;
    expect(plan.headScale).toBeCloseTo(0.8526, 3);
    expect(plan.shoulderWidth).toBeCloseTo(0.3032, 3);
    expect(plan.pos("Head")!.y).toBeCloseTo(1.5496, 3);
    expect(plan.pos("neck_01")!.y).toBeCloseTo(1.4849, 3);
    expect(plan.pos("pelvis")!.y).toBeCloseTo(0.9318, 3);
  });

  it("sources: one superhero shell source per base with golden vertex/triangle counts", () => {
    const male = loaded.get("superhero-male")!.plan.sources;
    const female = loaded.get("superhero-female")!.plan.sources;
    expect(male).toHaveLength(1);
    expect(female).toHaveLength(1);
    expect(male[0].geo.getAttribute("position").count).toBe(7281);
    expect((male[0].geo.getIndex()?.count ?? 0) / 3).toBe(12566);
    expect(female[0].geo.getAttribute("position").count).toBe(7376);
    expect((female[0].geo.getIndex()?.count ?? 0) / 3).toBe(12812);
  });

  it("bodyBoneIndex resolves rig names and rejects unknown bones", () => {
    const { plan, skeleton } = loaded.get("superhero-male")!;
    const idx = plan.bodyBoneIndex("upperarm_l");
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(skeleton.bones[idx].name).toBe("upperarm_l");
    expect(plan.bodyBoneIndex("nope-not-a-bone")).toBe(-1);
    expect(plan.pos("nope-not-a-bone")).toBeNull();
  });

  it("nearestVert finds a Head-dominant vertex near the head front", () => {
    const { plan } = loaded.get("superhero-male")!;
    const head = plan.pos("Head")!;
    const target = head.clone().add(new THREE.Vector3(0, 0.02, 0.09));
    const hit = plan.nearestVert(new Set(["Head"]), target);
    expect(hit).not.toBeNull();
    expect(hit!.pos.distanceTo(target)).toBeLessThan(0.1);
    expect(hit!.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 2);
  });
});
