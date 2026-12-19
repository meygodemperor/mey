import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { shellSourcesFrom } from "../garment";
import { buildMeasurementPlan } from "../measure";
import {
  axisAngleDeg,
  distanceToAxis,
  solveTargetsPose,
  type PoseGrips,
  type PoseTargets,
  type TargetSolveResult,
} from "../pose/targets";
import { freshClone, loadBaseScene } from "./helpers";
import type { BaseId } from "@/lib/character-types";

/**
 * Golden tests — Phase D target/CCDIK pose solver + grips, on BOTH
 * bases, exercising the real CCDIKSolver. Targets/grips are read
 * from the migrated god-emperor state (the contract Phase D ships).
 * Residuals are angular (direction from chain root), gate ≤1°.
 * Measured at pin time: worst residual 0.054° (female right wrist).
 */

interface MigratedState {
  pose: { targets?: PoseTargets; grips?: PoseGrips; bones?: unknown };
}

const results = new Map<BaseId, TargetSolveResult>();
let targets: PoseTargets;
let grips: PoseGrips;

beforeAll(async () => {
  const statePath = fileURLToPath(
    new URL("../../../characters/god-emperor/state.json", import.meta.url),
  );
  const state = JSON.parse(readFileSync(statePath, "utf8")) as MigratedState;
  if (!state.pose.targets || !state.pose.grips) {
    throw new Error("god-emperor state not migrated to pose v2");
  }
  targets = state.pose.targets;
  grips = state.pose.grips;
  const mounts = {
    right: { eulerDeg: [0, 0, 0] as [number, number, number] },
    left: { eulerDeg: [0, 0, 18] as [number, number, number] },
  };
  for (const baseId of ["superhero-male", "superhero-female"] as BaseId[]) {
    const scene = await loadBaseScene(baseId);
    const { root, skeleton } = freshClone(scene);
    let mesh: THREE.SkinnedMesh | null = null;
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!mesh && m.isSkinnedMesh && m.skeleton === skeleton) mesh = m;
    });
    if (!mesh) throw new Error(`no skinned mesh for ${baseId}`);
    root.updateMatrixWorld(true);
    const restInv = new Map<string, THREE.Matrix4>();
    for (const b of skeleton.bones) {
      restInv.set(b.name, b.matrixWorld.clone().invert());
    }
    const plan = buildMeasurementPlan(
      skeleton,
      restInv,
      shellSourcesFrom(scene, skeleton),
    );
    results.set(
      baseId,
      solveTargetsPose(root, mesh, skeleton, plan, targets, grips, mounts),
    );
  }
}, 120000);

describe("migrated state contract", () => {
  it("god-emperor pose is targets+grips v2 (no Euler bone dict)", () => {
    const statePath = fileURLToPath(
      new URL("../../../characters/god-emperor/state.json", import.meta.url),
    );
    const state = JSON.parse(readFileSync(statePath, "utf8")) as MigratedState;
    expect(state.pose.bones).toBeUndefined();
    expect(state.pose.targets?.rightWrist).toBeDefined();
    expect(state.pose.grips?.right?.type).toBe("wrap");
  });
});

describe.each(["superhero-male", "superhero-female"] as BaseId[])(
  "CCDIK residuals (%s)",
  (baseId) => {
    it("all four chain residuals ≤1°", () => {
      const r = results.get(baseId)!.residuals;
      expect(r.rightWristDeg).toBeLessThanOrEqual(1);
      expect(r.leftWristDeg).toBeLessThanOrEqual(1);
      expect(r.rightAnkleDeg).toBeLessThanOrEqual(1);
      expect(r.leftAnkleDeg).toBeLessThanOrEqual(1);
    });
  },
);

describe("grip golden", () => {
  it("right blade axis horizontal (≤1° from +X) on both bases", () => {
    for (const baseId of ["superhero-male", "superhero-female"] as BaseId[]) {
      const g = results.get(baseId)!.grips.right!;
      expect(axisAngleDeg(g.axisWorld, new THREE.Vector3(1, 0, 0))).toBeLessThanOrEqual(1);
    }
  });

  it("left sword axis matches authored diagonal (≤1°) on both bases", () => {
    const desired = new THREE.Vector3(0.72, 0.58, 0.38).normalize();
    for (const baseId of ["superhero-male", "superhero-female"] as BaseId[]) {
      const g = results.get(baseId)!.grips.left!;
      expect(axisAngleDeg(g.axisWorld, desired)).toBeLessThanOrEqual(1);
    }
  });

  it("fingertips wrap the grip axis (≤45mm fingers, ≤65mm thumb)", () => {
    // measured maxima at pin time: fingers 0.037, thumb 0.057 (female)
    for (const baseId of ["superhero-male", "superhero-female"] as BaseId[]) {
      const res = results.get(baseId)!;
      for (const side of ["right", "left"] as const) {
        const g = res.grips[side]!;
        for (const finger of ["index", "middle", "ring", "pinky"]) {
          const tip = g.fingertips[finger];
          expect(tip, `${baseId} ${side} ${finger}`).toBeDefined();
          expect(distanceToAxis(tip, g.centreWorld, g.axisWorld)).toBeLessThanOrEqual(0.045);
        }
        const thumb = g.fingertips.thumb;
        expect(thumb).toBeDefined();
        expect(distanceToAxis(thumb, g.centreWorld, g.axisWorld)).toBeLessThanOrEqual(0.065);
      }
    }
  });
});
