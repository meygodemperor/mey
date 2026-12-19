import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { BaseId } from "@/lib/character-types";
import {
  buildMeasurementPlan,
  findSkeleton,
  type MeasurementPlan,
  type RestInverses,
  type ShellSourceLike,
} from "../measure";
import { shellSourcesFrom } from "../garment";

/**
 * Node GLB-loading harness for the golden tests — ported from the
 * pose-debug precedent (`/tmp/opencode/pose-debug.mjs`): GLTFLoader
 * + `globalThis.self = globalThis` shim (three's loader references
 * `self` for blob-URL textures; in Node those texture loads warn and
 * are skipped, geometry/skeleton are unaffected).
 */

(globalThis as unknown as Record<string, unknown>).self = globalThis;

const BASE_FILES: Record<BaseId, string> = {
  "superhero-male": "superhero-male.glb",
  "superhero-female": "superhero-female.glb",
};

const sceneCache = new Map<BaseId, Promise<THREE.Object3D>>();

export function baseGlbPath(baseId: BaseId): string {
  return fileURLToPath(
    new URL(
      `../../../public/models/base/${BASE_FILES[baseId]}`,
      import.meta.url,
    ),
  );
}

/** Load (once per process) the parsed base GLB scene, uncloned. */
export function loadBaseScene(baseId: BaseId): Promise<THREE.Object3D> {
  let cached = sceneCache.get(baseId);
  if (!cached) {
    cached = (async () => {
      const data = readFileSync(baseGlbPath(baseId));
      const loader = new GLTFLoader();
      const gltf = await loader.parseAsync(
        data.buffer.slice(
          data.byteOffset,
          data.byteOffset + data.byteLength,
        ) as ArrayBuffer,
        "",
      );
      return gltf.scene;
    })();
    sceneCache.set(baseId, cached);
  }
  return cached;
}

export interface LoadedBase {
  scene: THREE.Object3D;
  /** skeleton-cloned root, rest pose, matrixWorld updated */
  root: THREE.Object3D;
  skeleton: THREE.Skeleton;
  restInv: RestInverses;
  sources: ShellSourceLike[];
  plan: MeasurementPlan;
}

/** Fresh cloned base at rest + captured rest inverses + shell
 * sources + MeasurementPlan — mirrors CharacterModel's boot path. */
export async function loadBase(baseId: BaseId): Promise<LoadedBase> {
  const scene = await loadBaseScene(baseId);
  const fresh = freshClone(scene);
  const sources = shellSourcesFrom(scene, fresh.skeleton);
  const plan = buildMeasurementPlan(fresh.skeleton, fresh.restInv, sources);
  return { scene, ...fresh, sources, plan };
}

/** Fresh rest-pose clone of a loaded base scene (pose mutations on
 * one clone never leak into another test). */
export function freshClone(scene: THREE.Object3D): {
  root: THREE.Object3D;
  skeleton: THREE.Skeleton;
  restInv: RestInverses;
} {
  const root = skeletonClone(scene);
  root.updateMatrixWorld(true);
  const skeleton = findSkeleton(root);
  if (!skeleton) throw new Error("base clone has no skeleton");
  const restInv: RestInverses = new Map();
  for (const bone of skeleton.bones) {
    restInv.set(bone.name, bone.matrixWorld.clone().invert());
  }
  return { root, skeleton, restInv };
}

/** Find a bone by name anywhere under root (test-side lookup). */
export function boneByName(
  root: THREE.Object3D,
  name: string,
): THREE.Bone | null {
  let found: THREE.Bone | null = null;
  root.traverse((obj: THREE.Object3D) => {
    if (!found && obj.name === name && (obj as THREE.Bone).isBone) {
      found = obj as THREE.Bone;
    }
  });
  return found;
}

/** World direction from a bone to its first bone child (limb axis). */
export function boneDir(root: THREE.Object3D, name: string) {
  const bone = boneByName(root, name);
  if (!bone) throw new Error(`bone ${name} not found`);
  const from = bone.getWorldPosition(new THREE.Vector3());
  const child = bone.children.find((c) => (c as THREE.Bone).isBone) ?? bone;
  const to = child.getWorldPosition(new THREE.Vector3());
  return {
    from,
    dir: to.sub(from.clone()).normalize(),
    childName: child.name,
  };
}
