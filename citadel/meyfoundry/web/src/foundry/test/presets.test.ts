import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { POSES, resolvePose } from "@/lib/poses";
import { applyFKPose, collectSkeletonBones } from "../pose";
import { boneByName, freshClone, loadBaseScene } from "./helpers";

/**
 * UAL2 preset sanity (Phase C2): each extracted stance, applied
 * through the real FK solver on the male rig, must move its
 * landmark joints materially from rest (the stance reads) with
 * all-finite positions. Exact UAL frame positions are proportions-
 * dependent; displacement direction is the contract.
 */

const EXPECTED: Record<string, (m: Map<string, THREE.Vector3>, rest: Map<string, THREE.Vector3>) => void> = {
  "ready-idle": (m, rest) => {
    expect(m.get("hand_r")!.y).toBeLessThan(rest.get("hand_r")!.y - 0.3);
    expect(m.get("hand_l")!.y).toBeLessThan(rest.get("hand_l")!.y - 0.3);
  },
  "walk-carry": (m, rest) => {
    expect(Math.abs(m.get("foot_l")!.y - rest.get("foot_l")!.y)).toBeGreaterThan(0.05);
    expect(m.get("hand_r")!.z).toBeGreaterThan(rest.get("hand_r")!.z + 0.1);
  },
  "shield-guard": (m, rest) => {
    expect(m.get("hand_l")!.z).toBeGreaterThan(rest.get("hand_l")!.z + 0.15);
  },
  "victory-open": (m, rest) => {
    expect(Math.abs(m.get("hand_r")!.x)).toBeLessThan(Math.abs(rest.get("hand_r")!.x) - 0.2);
    expect(Math.abs(m.get("hand_l")!.x)).toBeLessThan(Math.abs(rest.get("hand_l")!.x) - 0.2);
  },
  "sword-guard": (m, rest) => {
    expect(m.get("hand_l")!.z).toBeGreaterThan(rest.get("hand_l")!.z + 0.15);
    expect(m.get("hand_l")!.y).toBeLessThan(rest.get("hand_l")!.y - 0.3);
  },
  "overhand-throw": (m, rest) => {
    expect(m.get("hand_r")!.z).toBeGreaterThan(rest.get("hand_r")!.z + 0.3);
    expect(m.get("Head")!.z).toBeGreaterThan(rest.get("Head")!.z + 0.15);
  },
};

describe("UAL2 extracted presets", () => {
  for (const name of Object.keys(EXPECTED)) {
    it(`${name} poses the rig materially and finitely`, async () => {
      expect(POSES[name]).toBeDefined();
      const scene = await loadBaseScene("superhero-male");
      const { root, skeleton } = freshClone(scene);
      const rest = new Map<string, THREE.Vector3>();
      for (const b of skeleton.bones) {
        rest.set(b.name, b.getWorldPosition(new THREE.Vector3()));
      }
      applyFKPose(collectSkeletonBones(root), resolvePose({ preset: name }));
      root.updateMatrixWorld(true);
      const posed = new Map<string, THREE.Vector3>();
      for (const b of skeleton.bones) {
        const p = b.getWorldPosition(new THREE.Vector3());
        expect(Number.isFinite(p.x + p.y + p.z), name).toBe(true);
        posed.set(b.name, p);
      }
      void boneByName;
      EXPECTED[name](posed, rest);
    }, 60000);
  }
});
