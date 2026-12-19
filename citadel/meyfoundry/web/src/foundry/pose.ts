import * as THREE from "three";

/**
 * FK pose solver — extracted verbatim from `CharacterModel.tsx`
 * (Phase B) so the golden tests can exercise the real solver in Node.
 * Pure TS: no React, no DOM. Semantics unchanged (see `lib/poses.ts`):
 * each bone's world delta R is applied against its REST parent frame,
 * then FK-composed down the chain —
 * posedW = posedParent * inv(restParent) * R * restW.
 * Bones WITHOUT an entry inherit ancestor pose (FK propagation).
 * The old absolute-world version reset unposed children (forearm) to
 * rest orientation, cancelling the upper arm's raise — browser
 * achieved ~half the requested angle while single-bone Node math
 * looked exact (round-1 loop 1 root-cause fix).
 */

export type PoseBoneMap = Record<string, [number, number, number]>;

/** Union of bones across every skeleton in a subtree. */
export function collectSkeletonBones(root: THREE.Object3D): Set<THREE.Bone> {
  const allBones = new Set<THREE.Bone>();
  root.traverse((obj: THREE.Object3D) => {
    const sm = obj as THREE.SkinnedMesh;
    if (sm.isSkinnedMesh && sm.skeleton) {
      for (const b of sm.skeleton.bones) allBones.add(b);
    }
  });
  return allBones;
}

/**
 * Apply a world-Euler pose map to `allBones` in place (bone local
 * quaternions rewritten). Returns rest world positions by bone name,
 * captured BEFORE posing (for ?debugPose diagnostics + tests).
 * Process parents-first via recursion on bone objects (order-proof).
 */
export function applyFKPose(
  allBones: Iterable<THREE.Bone>,
  poseMap: PoseBoneMap,
): { restPos: Map<string, THREE.Vector3> } {
  const boneSet = allBones instanceof Set ? allBones : new Set(allBones);
  const rad = (d: number) => (d * Math.PI) / 180;
  const restWorldQ = new Map<THREE.Bone, THREE.Quaternion>();
  const restPos = new Map<string, THREE.Vector3>();
  for (const bone of boneSet) {
    restWorldQ.set(bone, bone.getWorldQuaternion(new THREE.Quaternion()));
    restPos.set(bone.name, bone.getWorldPosition(new THREE.Vector3()));
  }
  const posedWorldQ = new Map<THREE.Bone, THREE.Quaternion>();
  const resolveBone = (bone: THREE.Bone): THREE.Quaternion => {
    const memo = posedWorldQ.get(bone);
    if (memo) return memo;
    const parent = bone.parent as THREE.Bone | null;
    const parentInSet = parent && boneSet.has(parent) ? parent : null;
    const parentPosed = parentInSet
      ? resolveBone(parentInSet)
      : parent
        ? parent.getWorldQuaternion(new THREE.Quaternion())
        : new THREE.Quaternion();
    const parentRest = parentInSet
      ? restWorldQ.get(parentInSet)!
      : parentPosed.clone();
    const restW = restWorldQ.get(bone)!;
    const euler = poseMap[bone.name];
    const delta = euler
      ? new THREE.Quaternion().setFromEuler(
          new THREE.Euler(rad(euler[0]), rad(euler[1]), rad(euler[2])),
        )
      : new THREE.Quaternion();
    // posedW = parentPosed * inv(parentRest) * R * restW
    const posedW = parentPosed
      .clone()
      .multiply(parentRest.clone().invert())
      .multiply(delta)
      .multiply(restW);
    posedWorldQ.set(bone, posedW);
    bone.quaternion
      .copy(parentPosed.clone().invert().multiply(posedW))
      .normalize();
    return posedW;
  };
  for (const bone of boneSet) resolveBone(bone);
  return { restPos };
}
