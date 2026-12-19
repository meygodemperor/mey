import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import {
  closestPointOnSurface,
  type MeasurementPlan,
  type ShellSourceLike,
  type SurfaceHit,
} from "./measure";
import type { SeatingFrame } from "./seating";
import { decalBakeCache, geometryFingerprint, hashParts, vecKey } from "./bake-cache";

/**
 * Bind-space decal projection + skin-weight transfer (nextgen-2 T1.3;
 * Research A §A.5/A.4). Two projectors, one output contract — a
 * SkinnedMesh-ready BufferGeometry in bind (rest) space:
 *
 * 1. `boxProjectDecal` — stock three.js DecalGeometry (box clipper)
 *    run in bind space against the target shell, then POST-HOC
 *    barycentric weight transfer: every clipped vertex is re-hit
 *    against the shell (BVH closest point + triangle barycentrics),
 *    its skin weights interpolated from that triangle, merged to
 *    top-4 and renormalised — the Babylon slot-merge result without
 *    importing Babylon (algorithm ported, attribution: Babylon.js
 *    decalBuilder clip-lerp, Apache-2.0). `maxAngle` culls grazing /
 *    back-side triangles (the corner-smear cure, spite fork logic).
 * 2. `drapedDecalGeometry` — subdivided grid projected per-vertex
 *    onto the shell (fallback / fine-exit path): guaranteed
 *    conformance and controlled tessellation where the box clip of
 *    a coarse 13k-tri base yields too few interior triangles.
 *
 * Both ship as SkinnedMesh (bind to the shell skeleton exactly as
 * garment shells do), so decals are pose-proof by construction.
 */

export interface DecalProjectOptions {
  bones: Set<string>;
  /** lift above the target surface, metres (default 0.014: clears the
   * bodysuit inflation 0.006 + armor rung without the legacy 0.02 hover) */
  lift?: number;
  /** drop tris deviating from the frame normal by more than this (deg) */
  maxAngleDeg?: number;
}

function skinSlotsFromHit(
  plan: MeasurementPlan,
  hit: SurfaceHit | null,
  fallback: SurfaceHit | null,
): { indices: number[]; weights: number[] } {
  const use = hit ?? fallback;
  const acc = new Map<number, number>();
  if (use?.skinBySourceBone && use.source) {
    for (const [slot, w] of use.skinBySourceBone) {
      const name = use.source.boneNames[slot] ?? "";
      const bi = plan.bodyBoneIndex(name);
      if (bi >= 0 && w > 0) acc.set(bi, (acc.get(bi) ?? 0) + w);
    }
  }
  if (acc.size === 0) {
    // last resort: dominant bone of the centre hit
    const bi = fallback?.source
      ? plan.bodyBoneIndex(fallback.source.boneNames[0] ?? "")
      : -1;
    acc.set(Math.max(0, bi), 1);
  }
  const entries = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = entries.reduce((s, [, w]) => s + w, 0) || 1;
  const indices = [0, 0, 0, 0];
  const weights = [0, 0, 0, 0];
  entries.forEach(([bi, w], i) => {
    indices[i] = bi;
    weights[i] = w / sum;
  });
  return { indices, weights };
}

function hitFor(
  sources: ShellSourceLike[],
  bones: Set<string>,
  point: THREE.Vector3,
): SurfaceHit | null {
  return closestPointOnSurface(sources, bones, point);
}

/**
 * Box-clip projection (stock DecalGeometry) + barycentric transfer.
 * Returns null when the clip produces too little patch (< 24 tris) so
 * callers fall back to the draped grid.
 */
export function boxProjectDecal(
  plan: MeasurementPlan,
  frame: SeatingFrame,
  opts: DecalProjectOptions,
): THREE.BufferGeometry | null {
  const lift = opts.lift ?? 0.014;
  const maxAngleDeg = opts.maxAngleDeg ?? 62;
  const src = plan.sources[0];
  if (!src) return null;
  const mesh = new THREE.Mesh(src.geo);
  mesh.updateMatrixWorld(true);
  const euler = new THREE.Euler().setFromQuaternion(frame.quaternion, "XYZ");
  const width = frameWidth(frame);
  const height = frameHeight(frame);
  // Adaptive projector depth: on a curved chest the surface drops
  // behind the centre plane toward the patch edges (measured ~40mm
  // at bat width). A thin slab centred near the surface exits through
  // the surface before reaching the side faces (footprint shrinks
  // ~9%). Size the slab to the sampled surface drop instead, with
  // margin — deep enough to contain the patch, shallow enough (and
  // maxAngle-culled) to never reach the back.
  let minZ = 0, maxZ = 0;
  const cornerProbe = new THREE.Vector3();
  for (const [fx, fy] of [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) {
    cornerProbe
      .copy(frame.origin)
      .addScaledVector(frame.xAxis, fx * width)
      .addScaledVector(frame.yAxis, fy * height)
      .addScaledVector(frame.zAxis, 0.08);
    const h = hitFor(plan.sources, opts.bones, cornerProbe);
    if (!h) continue;
    const z = h.point.clone().sub(frame.origin).dot(frame.zAxis);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  const depth = maxZ - minZ + 0.05;
  const centreZ = (maxZ + minZ) / 2 + 0.015;
  const centre = frame.origin.clone().addScaledVector(frame.zAxis, centreZ);
  let clipped: THREE.BufferGeometry;
  try {
    clipped = new DecalGeometry(
      mesh,
      centre,
      euler,
      new THREE.Vector3(width, height, depth),
    );
  } catch {
    return null;
  }
  const posAttr = clipped.getAttribute("position") as THREE.BufferAttribute | null;
  const uvAttr = clipped.getAttribute("uv") as THREE.BufferAttribute | null;
  if (!posAttr || !uvAttr) return null;
  const index = clipped.getIndex();
  const triCount = index ? index.count / 3 : Math.floor(posAttr.count / 3);
  if (triCount < 24) return null;

  // per-vertex transfer: re-hit, lift along shell normal, skin slots
  const outPos: number[] = [];
  const outNor: number[] = [];
  const outUv: number[] = [];
  const skinIndex: number[] = [];
  const skinWeight: number[] = [];
  const remap = new Map<string, number>();
  const vert = new THREE.Vector3();
  // DecalGeometry output is non-indexed (soup): rebuild indexed with
  // exact-duplicate welding on (position, uv) so skinning is smooth.
  const keyOf = (p: THREE.Vector3, u: number, v: number) =>
    `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)},${u.toFixed(4)},${v.toFixed(4)}`;
  const indices: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), fn = new THREE.Vector3();
  const cosMax = Math.cos((maxAngleDeg * Math.PI) / 180);
  for (let t = 0; t < triCount; t++) {
    const ids = [0, 1, 2].map((k) => (index ? index.getX(t * 3 + k) : t * 3 + k));
    a.fromBufferAttribute(posAttr, ids[0]!);
    b.fromBufferAttribute(posAttr, ids[1]!);
    c.fromBufferAttribute(posAttr, ids[2]!);
    ab.subVectors(b, a); ac.subVectors(c, a); fn.crossVectors(ab, ac);
    if (fn.length() < 1e-12) continue;
    fn.normalize();
    if (fn.dot(frame.zAxis) < cosMax) continue; // maxAngle cull (corner smear)
    for (const id of ids) {
      vert.fromBufferAttribute(posAttr, id);
      const u = uvAttr.getX(id), v = uvAttr.getY(id);
      const key = keyOf(vert, u, v);
      let out = remap.get(key);
      if (out === undefined) {
        const hit = hitFor(plan.sources, opts.bones, vert);
        const lifted = hit
          ? vert.clone().addScaledVector(hit.normal, lift)
          : vert.clone().addScaledVector(frame.zAxis, lift);
        const skin = skinSlotsFromHit(plan, hit, frame.hit);
        out = outPos.length / 3;
        remap.set(key, out);
        outPos.push(lifted.x, lifted.y, lifted.z);
        const nrm = hit ? hit.normal : frame.zAxis;
        outNor.push(nrm.x, nrm.y, nrm.z);
        outUv.push(u, v);
        skinIndex.push(...skin.indices);
        skinWeight.push(...skin.weights);
      }
      indices.push(out);
    }
  }
  if (indices.length < 72) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(outPos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(outNor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(outUv, 2));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint16Array(skinIndex), 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeight, 4));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function frameWidth(frame: SeatingFrame): number {
  return (frame as SeatingFrame & { width?: number }).width ?? 0.24;
}
function frameHeight(frame: SeatingFrame): number {
  return (frame as SeatingFrame & { height?: number }).height ?? 0.24;
}

/** Attach requested footprint to a frame (width/height travel with it). */
export function sizedFrame(
  frame: SeatingFrame,
  width: number,
  height: number,
): SeatingFrame & { width: number; height: number } {
  return Object.assign(frame, { width, height });
}

/**
 * Draped-grid projection (Plan B projector): subdivided plane whose
 * vertices are BVH-projected onto the shell and lifted a uniform
 * amount — conformance by construction, planar UVs.
 */
export function drapedDecalGeometry(
  plan: MeasurementPlan,
  frame: SeatingFrame,
  opts: DecalProjectOptions & { segX?: number; segY?: number },
): THREE.BufferGeometry | null {
  const lift = opts.lift ?? 0.014;
  const width = frameWidth(frame);
  const height = frameHeight(frame);
  const segX = opts.segX ?? Math.min(36, Math.max(10, Math.round(width / 0.011)));
  const segY = opts.segY ?? Math.min(36, Math.max(10, Math.round(height / 0.011)));
  const probeOut = 0.08;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const skinIndex: number[] = [];
  const skinWeight: number[] = [];
  const indices: number[] = [];
  const probe = new THREE.Vector3();
  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      probe
        .copy(frame.origin)
        .addScaledVector(frame.xAxis, (u - 0.5) * width)
        .addScaledVector(frame.yAxis, (v - 0.5) * height)
        .addScaledVector(frame.zAxis, probeOut);
      const hit = hitFor(plan.sources, opts.bones, probe);
      const base = hit ? hit.point : probe.clone().addScaledVector(frame.zAxis, -probeOut);
      const nrm = hit ? hit.normal : frame.zAxis;
      const lifted = base.clone().addScaledVector(nrm, lift);
      positions.push(lifted.x, lifted.y, lifted.z);
      normals.push(nrm.x, nrm.y, nrm.z);
      uvs.push(u, v);
      const skin = skinSlotsFromHit(plan, hit, frame.hit);
      skinIndex.push(...skin.indices);
      skinWeight.push(...skin.weights);
    }
  }
  const cols = segX + 1;
  const maxAngleDeg = opts.maxAngleDeg ?? 62;
  const cosMax = Math.cos((maxAngleDeg * Math.PI) / 180);
  const P = (i: number) => new THREE.Vector3(positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!);
  const keepTri = (i0: number, i1: number, i2: number) => {
    const a = P(i0), b = P(i1), c = P(i2);
    const fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (fn.lengthSq() < 1e-14) return false;
    return fn.normalize().dot(frame.zAxis) >= cosMax;
  };
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const p = iy * cols + ix;
      const q = p + 1, r = p + cols, s = r + 1;
      if (keepTri(p, q, r)) indices.push(p, q, r);
      if (keepTri(q, s, r)) indices.push(q, s, r);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint16Array(skinIndex), 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeight, 4));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** Production projector: box clip first (exact source-tessellation
 * edges), draped grid when the clip is too coarse to read.
 * Content-hash cached (T4.1): same base+frame+spec in one session
 * reuses the baked geometry instead of re-clipping. */
export function projectSkinnedDecal(
  plan: MeasurementPlan,
  frame: SeatingFrame,
  opts: DecalProjectOptions & { forceDraped?: boolean },
): THREE.BufferGeometry | null {
  // Stable cross-load source fingerprint (NOT geo.uuid — per-load
  // random; disk bake persistence keys on content, F2.4).
  const srcFp = plan.sources[0] ? geometryFingerprint(plan.sources[0].geo) : "none";
  const key = hashParts([
    srcFp,
    vecKey(frame.origin),
    vecKey(frame.xAxis),
    vecKey(frame.yAxis),
    vecKey(frame.zAxis),
    frameWidth(frame),
    frameHeight(frame),
    opts.lift ?? 0.014,
    opts.maxAngleDeg ?? 62,
    [...opts.bones].sort().join(","),
    opts.forceDraped ? "draped" : "auto",
  ]);
  return decalBakeCache.getOrBuild(key, () => {
    if (!opts.forceDraped) {
      const boxed = boxProjectDecal(plan, frame, opts);
      if (boxed) {
        boxed.userData.projector = "box";
        return boxed;
      }
    }
    const draped = drapedDecalGeometry(plan, frame, opts);
    if (draped) draped.userData.projector = "draped";
    return draped as THREE.BufferGeometry;
  });
}
