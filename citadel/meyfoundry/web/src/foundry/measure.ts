import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";

/**
 * MeasurementPlan — the shared plan every part module consumes
 * (Mirage shared-plan discipline; plan §4 `measure.ts`).
 * Pure TS: no React, no DOM. Moved verbatim from `src/lib/generation.ts`
 * in Phase B (core rescue); `src/lib/generation.ts` remains as a
 * re-export shim for existing imports.
 */

export interface ShellSourceLike {
  geo: THREE.BufferGeometry;
  boneNames: string[];
  bindMatrix: THREE.Matrix4;
}

export interface NearestVertHit {
  pos: THREE.Vector3;
  boneIndices: number[];
  weights: number[];
  source: ShellSourceLike;
}

export interface MeasurementPlan {
  /** rest-world position of a rig bone */
  pos(name: string): THREE.Vector3 | null;
  /** neck→Head distance ratio vs male reference 0.0835, clamped */
  headScale: number;
  /** distance between upperarm_l/r rest origins */
  shoulderWidth: number;
  /** shell sources (original body geos + skeleton names) */
  sources: ShellSourceLike[];
  /** dominant-skin-bone vertex nearest to target (with skin data) */
  nearestVert(bones: Set<string>, target: THREE.Vector3): NearestVertHit | null;
  /** body-skeleton index by bone name */
  bodyBoneIndex(name: string): number;
  /** the body skeleton this plan was measured from (null on the
   * empty fallback plan) — garment engine bodysuit mode needs it */
  skeleton: THREE.Skeleton | null;
}

export interface SurfaceHit {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  distance: number;
  /** barycentric coordinates of `point` in the hit triangle */
  bary?: [number, number, number];
  /** vertex indices of the hit triangle in `source` */
  vertIndices?: [number, number, number];
  /** source geometry the hit triangle came from */
  source?: ShellSourceLike;
  /**
   * Skin weights at `point`: the three triangle vertices' per-bone
   * weights blended by `bary` (round-2 system review; garment-loft
   * builders inherit exact weights instead of nearest-vert luck).
   * Bone indices are SOURCE slots — map via `source.boneNames`.
   */
  skinBySourceBone?: Map<number, number>;
}

/* ---- BVH surface queries (Phase C garment engine) ----
 * three-mesh-bvh backed closest-point / nearest-vertex search with
 * dominant-bone filtering, replacing the Phase B linear vertex
 * scans. Entries are cached per source geometry (sources share the
 * scene geometries across pieces, so the tree builds once). */

interface BvhEntry {
  bvh: MeshBVH;
  domBone: string[];
}

const bvhCache = new WeakMap<THREE.BufferGeometry, BvhEntry | null>();

function bvhEntry(src: ShellSourceLike): BvhEntry | null {
  const geo = src.geo;
  const cached = bvhCache.get(geo);
  if (cached !== undefined) return cached;
  let entry: BvhEntry | null = null;
  const si = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
  const sw = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
  if (geo.getIndex() && si && sw) {
    const domBone: string[] = new Array(geo.getAttribute("position").count);
    for (let i = 0; i < domBone.length; i++) {
      let dom = -1, domW = -1;
      for (let k = 0; k < si.itemSize; k++) {
        const w = sw.getComponent(i, k);
        if (w > domW) { domW = w; dom = si.getComponent(i, k); }
      }
      domBone[i] = src.boneNames[dom] ?? "";
    }
    try {
      entry = { bvh: new MeshBVH(geo), domBone };
    } catch {
      entry = null;
    }
  }
  bvhCache.set(geo, entry);
  return entry;
}

/**
 * Closest point on the (dominant-bone-filtered) body surface to
 * `target`, BVH-accelerated. Unlike the old vertex scan, returns a
 * point ON a triangle (barycentric), plus the interpolated surface
 * normal — seam curves ride the measured surface, not vertex luck.
 * A triangle qualifies when any of its vertices is dominant-weighted
 * to a bone in `bones`.
 */
export function closestPointOnSurface(
  sources: ShellSourceLike[],
  bones: Set<string>,
  target: THREE.Vector3,
): SurfaceHit | null {
  let best: SurfaceHit | null = null;
  let bestD2 = Infinity;
  const tmpPoint = new THREE.Vector3();
  const bary = new THREE.Vector3();
  for (const src of sources) {
    const entry = bvhEntry(src);
    if (!entry) continue;
    const { bvh, domBone } = entry;
    const geo = src.geo;
    const index = geo.getIndex()!;
    const nrmAttr = geo.getAttribute("normal") as THREE.BufferAttribute | null;
    const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
    let hitPoint: THREE.Vector3 | null = null;
    let hitTri = -1;
    let hitBary: [number, number, number] | null = null;
    let hitD2 = bestD2;
    bvh.shapecast({
      intersectsBounds(box) {
        return box.distanceToPoint(target) <= Math.sqrt(hitD2);
      },
      intersectsTriangle(tri, triIndex) {
        const i0 = index.getX(triIndex * 3);
        const i1 = index.getX(triIndex * 3 + 1);
        const i2 = index.getX(triIndex * 3 + 2);
        if (!bones.has(domBone[i0]) && !bones.has(domBone[i1]) && !bones.has(domBone[i2])) {
          return false;
        }
        const pt = tri.closestPointToPoint(target, tmpPoint);
        const d2 = pt.distanceToSquared(target);
        if (d2 < hitD2) {
          hitD2 = d2;
          hitPoint = pt.clone();
          hitTri = triIndex;
          THREE.Triangle.getBarycoord(pt, tri.a, tri.b, tri.c, bary);
          hitBary = [bary.x, bary.y, bary.z];
        }
        return false;
      },
    });
    if (hitPoint && hitTri >= 0 && hitD2 < bestD2) {
      const i0 = index.getX(hitTri * 3);
      const i1 = index.getX(hitTri * 3 + 1);
      const i2 = index.getX(hitTri * 3 + 2);
      const normal = new THREE.Vector3();
      if (nrmAttr && hitBary) {
        const v = new THREE.Vector3();
        const w = [hitBary[0], hitBary[1], hitBary[2]];
        const idxs = [i0, i1, i2];
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(nrmAttr, idxs[k]);
          normal.addScaledVector(v, w[k]);
        }
        if (normal.lengthSq() < 1e-12) normal.set(0, 1, 0);
        normal.normalize();
      } else {
        const a = new THREE.Vector3().fromBufferAttribute(posAttr, i0);
        const b = new THREE.Vector3().fromBufferAttribute(posAttr, i1);
        const c = new THREE.Vector3().fromBufferAttribute(posAttr, i2);
        normal.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
      }
      const hitObj: SurfaceHit = {
        point: hitPoint,
        normal,
        distance: Math.sqrt(hitD2),
        source: src,
      };
      if (hitBary) {
        const idxs: [number, number, number] = [i0, i1, i2];
        hitObj.bary = hitBary;
        hitObj.vertIndices = idxs;
        const si = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
        const sw = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
        if (si && sw) {
          const blended = new Map<number, number>();
          for (let c = 0; c < 3; c++) {
            const vi = idxs[c];
            for (let k = 0; k < si.itemSize; k++) {
              const w = sw.getComponent(vi, k) * hitBary[c];
              if (w <= 0) continue;
              const bone = si.getComponent(vi, k);
              blended.set(bone, (blended.get(bone) ?? 0) + w);
            }
          }
          hitObj.skinBySourceBone = blended;
        }
      }
      best = hitObj;
      bestD2 = hitD2;
    }
  }
  return best;
}

export type RestInverses = Map<string, THREE.Matrix4>;

/** First skeleton found in a subtree (body skeleton of the base clone). */
export function findSkeleton(root: THREE.Object3D): THREE.Skeleton | null {
  let found: THREE.Skeleton | null = null;
  root.traverse((obj: THREE.Object3D) => {
    if (!found && (obj as THREE.SkinnedMesh).isSkinnedMesh) {
      found = (obj as THREE.SkinnedMesh).skeleton;
    }
  });
  return found;
}

/** Rest-world position of a bone from its captured rest inverse.
 * The anthropometric anchor every procedural mount derives from —
 * mounts are bone-relative offsets, never absolute male coordinates,
 * so any base/proportion works (round-1 loop 3 parity fix). */
export function restBonePos(
  restInv: RestInverses,
  name: string,
): THREE.Vector3 | null {
  const inv = restInv.get(name);
  if (!inv) return null;
  return new THREE.Vector3().setFromMatrixPosition(inv.clone().invert());
}

export function buildMeasurementPlan(
  skeleton: THREE.Skeleton,
  restInv: RestInverses,
  sources: ShellSourceLike[],
): MeasurementPlan {
  const posCache = new Map<string, THREE.Vector3 | null>();
  const pos = (name: string) => {
    if (!posCache.has(name)) {
      const inv = restInv.get(name);
      posCache.set(
        name,
        inv ? new THREE.Vector3().setFromMatrixPosition(inv.clone().invert()) : null,
      );
    }
    return posCache.get(name) ?? null;
  };
  const neck = pos("neck_01");
  const head = pos("Head");
  const headScale =
    neck && head
      ? Math.min(1.15, Math.max(0.8, neck.distanceTo(head) / 0.0835))
      : 1;
  const uaR = pos("upperarm_r");
  const uaL = pos("upperarm_l");
  const shoulderWidth = uaR && uaL ? uaR.distanceTo(uaL) : 0.424;
  const byName = new Map(skeleton.bones.map((b, i) => [b.name, i]));
  const v = new THREE.Vector3();
  return {
    pos,
    headScale,
    shoulderWidth,
    sources,
    skeleton,
    bodyBoneIndex: (name) => byName.get(name) ?? -1,
    nearestVert(bones, target) {
      // BVH-accelerated (Phase C): shapecast pruned by best distance,
      // vertices of qualifying triangles tested exactly as before.
      let best: NearestVertHit | null = null;
      let bestD2 = Infinity;
      for (const src of sources) {
        const entry = bvhEntry(src);
        if (!entry) continue;
        const attr = src.geo.getAttribute("position") as THREE.BufferAttribute;
        const si = src.geo.getAttribute("skinIndex") as THREE.BufferAttribute;
        const sw = src.geo.getAttribute("skinWeight") as THREE.BufferAttribute;
        const index = src.geo.getIndex()!;
        entry.bvh.shapecast({
          intersectsBounds(box) {
            return box.distanceToPoint(target) <= Math.sqrt(bestD2);
          },
          intersectsTriangle(_tri, triIndex) {
            for (let k = 0; k < 3; k++) {
              const vi = index.getX(triIndex * 3 + k);
              if (!bones.has(entry.domBone[vi])) continue;
              v.fromBufferAttribute(attr, vi);
              const d2 = v.distanceToSquared(target);
              if (d2 < bestD2) {
                bestD2 = d2;
                const boneIndices: number[] = [];
                const weights: number[] = [];
                for (let kk = 0; kk < si.itemSize; kk++) {
                  boneIndices.push(si.getComponent(vi, kk));
                  weights.push(sw.getComponent(vi, kk));
                }
                best = { pos: v.clone(), boneIndices, weights, source: src };
              }
            }
            return false;
          },
        });
      }
      return best;
    },
  };
}

/** Fallback plan when no skeleton is available (pieces never render
 * in that state; mounts must still type-check and stay inert). */
export function emptyMeasurementPlan(): MeasurementPlan {
  return {
    pos: () => null,
    headScale: 1,
    shoulderWidth: 0.424,
    sources: [],
    nearestVert: () => null,
    bodyBoneIndex: () => -1,
    skeleton: null,
  };
}
