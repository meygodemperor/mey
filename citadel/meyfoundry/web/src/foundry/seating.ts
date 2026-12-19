import * as THREE from "three";
import {
  closestPointOnSurface,
  type MeasurementPlan,
  type ShellSourceLike,
  type SurfaceHit,
} from "./measure";

/**
 * Seating frames for decals/emblems (nextgen-2 T1.1; Research A §B.2).
 *
 * Root cause of the crooked sigils (rounds 1-3): CharacterModel seated
 * the chest plane at `hit.point + 0.02*hit.normal` but DISCARDED
 * `hit.normal` for orientation — a hardcoded `rx={-8}` on a flat plane.
 * This module computes the frame the normal was always owed:
 *  - smoothed surface normal: barycentric vertex-normal average over a
 *    3x3 patch across the emblem width (not the raw low-poly face
 *    normal, which jitters triangle-to-triangle);
 *  - skeleton-referenced roll: the bone's rest-up direction projected
 *    onto the tangent plane, so emblem "up" means anatomical up on
 *    every hero, with a degenerate-cross guard when normal ~= refUp.
 * Pure TS, Node-testable. Frames are bind-space (rest world).
 */

export interface SeatingFrame {
  /** surface point at the patch centre (not lifted) */
  origin: THREE.Vector3;
  xAxis: THREE.Vector3;
  yAxis: THREE.Vector3;
  /** smoothed surface normal */
  zAxis: THREE.Vector3;
  quaternion: THREE.Quaternion;
  /** centre BVH hit (point + barycentric vertex normal + skin blend) */
  hit: SurfaceHit;
  /** raw centre-triangle interpolated normal (pre-smoothing) */
  centreNormal: THREE.Vector3;
  /** how many patch samples contributed to the smoothed normal */
  patchSamples: number;
  /** intended decal footprint (metres) the frame was smoothed over */
  width?: number;
  height?: number;
}

const WORLD_Y = new THREE.Vector3(0, 1, 0);
const WORLD_Z = new THREE.Vector3(0, 0, 1);
const WORLD_X = new THREE.Vector3(1, 0, 0);

/**
 * Orthonormal frame axes from a normal + reference up.
 * Z = normal, Y = refUp projected on the tangent plane,
 * X = Y x Z (right-handed: X x Y = Z). Degenerate guard: when refUp is
 * near-parallel to the normal, fall back to the world axis least
 * aligned with the normal (never silent NaN roll).
 */
export function frameAxes(
  normal: THREE.Vector3,
  refUp: THREE.Vector3,
): { xAxis: THREE.Vector3; yAxis: THREE.Vector3; zAxis: THREE.Vector3 } {
  const zAxis = normal.clone();
  if (zAxis.lengthSq() < 1e-12) zAxis.copy(WORLD_Z);
  zAxis.normalize();
  let up = refUp.clone();
  if (up.lengthSq() < 1e-12) up.copy(WORLD_Y);
  up.normalize();
  if (Math.abs(up.dot(zAxis)) > 0.99) {
    // degenerate-cross guard: pick the world axis least aligned with Z
    const candidates = [WORLD_Y, WORLD_Z, WORLD_X];
    candidates.sort(
      (a, b) => Math.abs(a.dot(zAxis)) - Math.abs(b.dot(zAxis)),
    );
    up = candidates[0].clone();
  }
  const yAxis = up.addScaledVector(zAxis, -up.dot(zAxis));
  if (yAxis.lengthSq() < 1e-12) yAxis.copy(WORLD_Y).addScaledVector(zAxis, -WORLD_Y.dot(zAxis));
  yAxis.normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
  return { xAxis, yAxis, zAxis };
}

export function quaternionFromFrame(
  xAxis: THREE.Vector3,
  yAxis: THREE.Vector3,
  zAxis: THREE.Vector3,
): THREE.Quaternion {
  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/**
 * Smoothed normal over a 3x3 patch across the emblem footprint:
 * sample the surface at centre + X*dx + Y*dy (probe pushed 0.06m out
 * along the centre normal so the closest hit is the outer surface),
 * weight each sample normal by alignment with the centre normal.
 */
export function smoothedSurfaceNormal(
  sources: ShellSourceLike[],
  bones: Set<string>,
  centre: SurfaceHit,
  width: number,
  height: number,
  refUp: THREE.Vector3,
): { normal: THREE.Vector3; samples: number } {
  const axes = frameAxes(centre.normal, refUp);
  const acc = new THREE.Vector3();
  let samples = 0;
  const fracs = [-0.5, 0, 0.5];
  const probeOut = 0.06;
  for (const fy of fracs) {
    for (const fx of fracs) {
      const probe = centre.point
        .clone()
        .addScaledVector(axes.xAxis, fx * width)
        .addScaledVector(axes.yAxis, fy * height)
        .addScaledVector(centre.normal, probeOut);
      const hit = closestPointOnSurface(sources, bones, probe);
      if (!hit) continue;
      const align = Math.max(0, hit.normal.dot(centre.normal));
      const w = align * align;
      if (w <= 1e-6) continue;
      acc.addScaledVector(hit.normal, w);
      samples++;
    }
  }
  if (samples === 0 || acc.lengthSq() < 1e-12) {
    return { normal: centre.normal.clone().normalize(), samples };
  }
  return { normal: acc.normalize(), samples };
}

/**
 * Full seating frame for a probe point outside the surface.
 * `probePoint` should sit outside the body along the expected normal
 * (the legacy chest mount probed spine03 + (0, yOff, 0.35)).
 */
export function computeSeatingFrame(
  sources: ShellSourceLike[],
  bones: Set<string>,
  probePoint: THREE.Vector3,
  refUp: THREE.Vector3,
  width: number,
  height: number,
): SeatingFrame | null {
  const hit = closestPointOnSurface(sources, bones, probePoint);
  if (!hit) return null;
  const centreNormal = hit.normal.clone().normalize();
  const smoothed = smoothedSurfaceNormal(
    sources,
    bones,
    hit,
    width,
    height,
    refUp,
  );
  const { xAxis, yAxis, zAxis } = frameAxes(smoothed.normal, refUp);
  return {
    origin: hit.point.clone(),
    xAxis,
    yAxis,
    zAxis,
    quaternion: quaternionFromFrame(xAxis, yAxis, zAxis),
    hit,
    centreNormal,
    patchSamples: smoothed.samples,
    width,
    height,
  };
}

/** Skeleton-referenced "up" for the chest: spine_03 -> Head direction
 * in rest space (falls back spine_02->spine_03, then world Y). */
export function chestRefUp(plan: MeasurementPlan): THREE.Vector3 {
  const spine03 = plan.pos("spine_03");
  const head = plan.pos("Head");
  if (spine03 && head) {
    const v = head.clone().sub(spine03);
    if (v.lengthSq() > 1e-9) return v.normalize();
  }
  const spine02 = plan.pos("spine_02");
  if (spine02 && spine03) {
    const v = spine03.clone().sub(spine02);
    if (v.lengthSq() > 1e-9) return v.normalize();
  }
  return WORLD_Y.clone();
}

/** Skeleton-referenced "up" for the forehead: neck_01 -> Head. */
export function foreheadRefUp(plan: MeasurementPlan): THREE.Vector3 {
  const neck = plan.pos("neck_01");
  const head = plan.pos("Head");
  if (neck && head) {
    const v = head.clone().sub(neck);
    if (v.lengthSq() > 1e-9) return v.normalize();
  }
  return WORLD_Y.clone();
}

/** Legacy chest frame (measured root cause): origin lifted along the
 * hit normal, orientation hardcoded rx=-8deg. Kept ONLY so probes can
 * measure the before state against the fixed frame. */
export function legacyChestFrame(
  plan: MeasurementPlan,
  yOff: number,
  width: number,
  height: number,
): SeatingFrame | null {
  const spine03 = plan.pos("spine_03") ?? new THREE.Vector3(0, 1.311, 0.007);
  const bones = new Set(["spine_02", "spine_03"]);
  const hit = closestPointOnSurface(
    plan.sources,
    bones,
    spine03.clone().add(new THREE.Vector3(0, yOff, 0.35)),
  );
  if (!hit) return null;
  const origin = hit.point.clone().addScaledVector(hit.normal, 0.02);
  const rad = (d: number) => (d * Math.PI) / 180;
  const quaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(rad(-8), 0, 0),
  );
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 1),
  );
  void m;
  const xAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion);
  const yAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion);
  const zAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion);
  void width;
  void height;
  return {
    origin,
    xAxis,
    yAxis,
    zAxis,
    quaternion,
    hit,
    centreNormal: hit.normal.clone(),
    patchSamples: 1,
  };
}
