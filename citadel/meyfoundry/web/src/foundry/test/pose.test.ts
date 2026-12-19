import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import { applyFKPose, collectSkeletonBones } from "../pose";
import { boneByName, boneDir, freshClone, loadBaseScene } from "./helpers";
import type { BaseId } from "@/lib/character-types";

/**
 * Golden tests — FK pose solver (`src/foundry/pose.ts`, extracted
 * verbatim from CharacterModel in Phase B).
 * Semantics (lib/poses.ts): world-Euler delta R per bone against its
 * REST parent frame, FK-composed down the chain; unposed bones
 * inherit ancestor pose.
 * Node truth (notes.md): world Rz(−78°) on `upperarm_l` (screen-right
 * arm, rest direction +X) → arm down.
 */

let maleScene: THREE.Object3D;

beforeAll(async () => {
  maleScene = await loadBaseScene("superhero-male" satisfies BaseId);
}, 60000);

function posedMale(poseMap: Record<string, [number, number, number]>) {
  const { root } = freshClone(maleScene);
  applyFKPose(collectSkeletonBones(root), poseMap);
  root.updateMatrixWorld(true);
  return root;
}

describe("FK pose solver — rest handedness", () => {
  it("at rest upperarm_l points +X (screen-right), upperarm_r points −X (screen-left)", () => {
    const root = posedMale({});
    expect(boneDir(root, "upperarm_l").dir.x).toBeGreaterThan(0.99);
    expect(boneDir(root, "upperarm_r").dir.x).toBeLessThan(-0.99);
    expect(Math.abs(boneDir(root, "upperarm_l").dir.y)).toBeLessThan(0.05);
  });
});

describe("FK pose solver — single-bone cases", () => {
  it("upperarm_l world Rz(−78°) → arm down (dir ≈ [0.208, −0.978, −0.03])", () => {
    const root = posedMale({ upperarm_l: [0, 0, -78] });
    const { dir } = boneDir(root, "upperarm_l");
    expect(dir.y).toBeLessThan(-0.9);
    expect(Math.abs(dir.x - 0.208)).toBeLessThan(0.03);
    expect(Math.abs(dir.y + 0.978)).toBeLessThan(0.03);
    expect(Math.abs(dir.z + 0.03)).toBeLessThan(0.06);
  });

  it("unposed child (lowerarm_l) inherits parent pose: same limb direction, hand drops", () => {
    const rest = posedMale({});
    const restHand = boneByName(rest, "hand_l")!.getWorldPosition(
      new THREE.Vector3(),
    );
    const root = posedMale({ upperarm_l: [0, 0, -78] });
    const parent = boneDir(root, "upperarm_l").dir;
    const child = boneDir(root, "lowerarm_l").dir;
    // child inherits: directions agree (same rotation applied down-chain)
    expect(parent.dot(child)).toBeGreaterThan(0.99);
    const hand = boneByName(root, "hand_l")!.getWorldPosition(
      new THREE.Vector3(),
    );
    expect(restHand.y).toBeCloseTo(1.4555, 2);
    expect(hand.y).toBeLessThan(1.05);
    expect(hand.y).toBeGreaterThan(0.85);
    expect(hand.y).toBeCloseTo(0.972, 1);
  });

  it("unposed opposite arm (upperarm_r) stays at rest while _l is posed", () => {
    const root = posedMale({ upperarm_l: [0, 0, -78] });
    const { dir } = boneDir(root, "upperarm_r");
    expect(dir.x).toBeLessThan(-0.99);
    expect(Math.abs(dir.y)).toBeLessThan(0.05);
  });

  it("upperarm_r world Rz(−78°) → screen-left arm up (dir.y > 0.9)", () => {
    const root = posedMale({ upperarm_r: [0, 0, -78] });
    const { dir } = boneDir(root, "upperarm_r");
    expect(dir.y).toBeGreaterThan(0.9);
    // opposite arm untouched
    expect(boneDir(root, "upperarm_l").dir.x).toBeGreaterThan(0.99);
  });
});
