import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  closestPointOnSurface,
  type MeasurementPlan,
  type ShellSourceLike,
} from "./measure";
import { geometryFingerprint, hashParts, ribbonBakeCache, vecKey } from "./bake-cache";

export { closestPointOnSurface };

/**
 * Garment shell toolkit — body-derived shells (garment-by-skin).
 * Pure TS: no React, no DOM. Moved verbatim from `CharacterModel.tsx`
 * in Phase B (core rescue); behaviour identical by construction.
 *
 * Borrowed technique (ThreeMojo/garment.rs): a part shell is the
 * body's own surface pushed out along its normals — it cannot
 * intersect the body, inherits skin weights exactly so it deforms
 * for free, and fits any proportion. Cover values ramp smoothly so
 * cuts run as clean curves, not triangle edges.
 */

export type ShellSource = ShellSourceLike;

/**
 * Bone-name aliases for older Quaternius rigs (Phase C2): Mixamo-style
 * names in Ultimate Modular / Pirate / Zombie / CubeWorld packs map to
 * the shared 65-bone Quaternius names. Trivial 1:1 renames only;
 * facial/eyelid extras fold to Head (near-zero skin weights).
 */
export const BONE_NAME_ALIASES: Record<string, string> = (() => {
  const map: Record<string, string> = {
    Root: "root",
    Body: "pelvis",
    Hips: "pelvis",
    Abdomen: "spine_01",
    Torso: "spine_02",
    Chest: "spine_03",
    Neck: "neck_01",
  };
  for (const [src, dst] of [
    ["Shoulder", "clavicle"],
    ["UpperArm", "upperarm"],
    ["LowerArm", "lowerarm"],
    ["Wrist", "hand"],
    ["Fist", "hand"],
    ["UpperLeg", "thigh"],
    ["LowerLeg", "calf"],
    ["Foot", "foot"],
    ["PT", "ball"],
  ] as const) {
    map[`${src}.L`] = `${dst}_l`;
    map[`${src}.R`] = `${dst}_r`;
  }
  for (const side of ["L", "R"] as const) {
    const s = side.toLowerCase();
    for (const f of ["Index", "Middle", "Ring", "Pinky"] as const) {
      map[`${f}1.${side}`] = `${f.toLowerCase()}_01_${s}`;
      map[`${f}2.${side}`] = `${f.toLowerCase()}_02_${s}`;
      map[`${f}3.${side}`] = `${f.toLowerCase()}_03_${s}`;
      map[`${f}4.${side}`] = `${f.toLowerCase()}_04_leaf_${s}`;
    }
    map[`Thumb1.${side}`] = `thumb_01_${s}`;
    map[`Thumb2.${side}`] = `thumb_02_${s}`;
    map[`Thumb3.${side}`] = `thumb_03_${s}`;
    map[`Thumb4.${side}`] = `thumb_04_leaf_${s}`;
    map[`Toe.${side}`] = `ball_${s}`;
    map[`PoleTarget.${side}`] = `foot_${s}`;
    map[`Eyelid.${side}`] = "Head";
  }
  for (let i = 1; i <= 5; i++) map[`Tongue${i}`] = "Head";
  map.TopMouth = "Head";
  map.BottomMouth = "Head";
  // three's GLTFLoader sanitizes bone names (dots stripped, e.g.
  // "UpperArm.L" -> "UpperArmL") — register undotted variants too
  for (const [key, value] of Object.entries({ ...map })) {
    if (key.includes(".")) map[key.replace(".", "")] = value;
  }
  return map;
})();

/** Rebind a piece's skinned meshes onto the BODY skeleton by bone name
 * (with the Phase C2 alias map for older Quaternius rigs). */
export function bindToBodySkeleton(
  pieceRoot: THREE.Object3D,
  bodySkeleton: THREE.Skeleton,
) {
  const byName = new Map(bodySkeleton.bones.map((b) => [b.name, b]));
  pieceRoot.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.SkinnedMesh;
    if (mesh.isSkinnedMesh && mesh.skeleton) {
      const bones = mesh.skeleton.bones.map(
        (b) => byName.get(b.name) ?? byName.get(BONE_NAME_ALIASES[b.name] ?? "") ?? b,
      );
      const rebound = new THREE.Skeleton(bones, mesh.skeleton.boneInverses);
      mesh.bind(rebound, mesh.bindMatrix);
    }
  });
}

/** Collect shell sources (original geos + per-mesh skeleton names +
 * bind matrices) from a cloned base scene bound to the body skeleton. */
export function shellSourcesFrom(
  baseScene: THREE.Object3D,
  skeleton: THREE.Skeleton,
): ShellSource[] {
  const clonedAll = skeletonClone(baseScene);
  bindToBodySkeleton(clonedAll, skeleton);
  const sources: ShellSource[] = [];
  clonedAll.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.SkinnedMesh;
    if (mesh.isSkinnedMesh && /superhero/i.test(mesh.name)) {
      sources.push({
        geo: mesh.geometry,
        boneNames: (mesh.skeleton?.bones ?? []).map((b) => b.name),
        bindMatrix: mesh.bindMatrix.clone(),
      });
    }
  });
  return sources;
}

/** Laplacian smoothing of position attribute over index adjacency. */
export function smoothPositions(
  geo: THREE.BufferGeometry,
  iterations: number,
  lambda = 0.5,
) {
  const index = geo.getIndex();
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  if (!index || iterations <= 0) return;
  const adjacency: Set<number>[] = Array.from({ length: pos.count }, () => new Set());
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    adjacency[a].add(b).add(c);
    adjacency[b].add(a).add(c);
    adjacency[c].add(a).add(b);
  }
  // Weld-aware adjacency: mirrored base meshes duplicate seam verts
  // (same position, disjoint triangles). Their one-sided neighbor
  // sets smooth them APART, opening cracks along seams (round-2
  // cowl crown evidence). Union the neighbor sets of verts sharing
  // a position so seam duplicates move together.
  {
    const byPos = new Map<string, number[]>();
    const pv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      pv.fromBufferAttribute(pos, i);
      const key = `${Math.round(pv.x * 1e4)},${Math.round(pv.y * 1e4)},${Math.round(pv.z * 1e4)}`;
      const arr = byPos.get(key);
      if (arr) arr.push(i);
      else byPos.set(key, [i]);
    }
    for (const group of byPos.values()) {
      if (group.length < 2) continue;
      const union = new Set<number>();
      for (const i of group) for (const n of adjacency[i]) union.add(n);
      for (const i of group) {
        adjacency[i] = new Set(union);
        adjacency[i].delete(i);
      }
    }
  }
  const arr = pos.array as Float32Array;
  const next = new Float32Array(arr);
  const v = new THREE.Vector3();
  const avg = new THREE.Vector3();
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < pos.count; i++) {
      const neighbours = adjacency[i];
      if (!neighbours.size) continue;
      avg.set(0, 0, 0);
      for (const n of neighbours) {
        v.fromArray(arr, n * 3);
        avg.add(v);
      }
      avg.multiplyScalar(1 / neighbours.size);
      v.fromArray(arr, i * 3);
      v.lerp(avg, lambda);
      v.toArray(next, i * 3);
    }
    arr.set(next);
  }
  pos.needsUpdate = true;
}

/* ---- skin-weight-safe subdivision (round-2 system review) ----
 * Interpolating midpoint (1→4) subdivision: original vertices keep
 * their exact positions/attributes; each edge midpoint is the
 * endpoint average, and skin weights are the per-bone average of
 * the endpoints (top-4 kept, renormalised). This is the linear
 * subdivision rule applied uniformly to every vertex attribute —
 * barycentric combinations commute with affine rules, so new
 * verts inherit valid weights by construction (Anisimov et al.,
 * "Subdividing Barycentric Coordinates", CAGD 2016). Naive Loop
 * subdivision would shrink the surface and need the same weight
 * treatment on moved verts; midpoint subdivision keeps the shell
 * exactly on the offset body surface, which is what a cover shell
 * wants. Applied BEFORE mask extraction, each level halves the
 * effective triangle size the cut edge can stair-step over
 * (round-2 cowl-cheek evidence: ~8mm base tris -> ~4mm at 1 level).
 * Seam-duplicate verts (same position, different index) get
 * distinct coincident midpoints, exactly as in the source mesh;
 * the weld-aware smoothing in extraction keeps them together. */

/** Merge two verts' skin influence lists (per bone slot), keep top 4. */
function blendSkinMidpoint(
  aIdx: number[], aW: number[], bIdx: number[], bW: number[],
): { indices: number[]; weights: number[] } {
  const merged = new Map<number, number>();
  for (let k = 0; k < aIdx.length; k++)
    if (aW[k] > 0) merged.set(aIdx[k], (merged.get(aIdx[k]) ?? 0) + aW[k] * 0.5);
  for (let k = 0; k < bIdx.length; k++)
    if (bW[k] > 0) merged.set(bIdx[k], (merged.get(bIdx[k]) ?? 0) + bW[k] * 0.5);
  const sorted = [...merged.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
  const sum = sorted.reduce((s, [, w]) => s + w, 0);
  const indices = [0, 0, 0, 0];
  const weights = [0, 0, 0, 0];
  if (sum <= 1e-9) {
    indices[0] = aIdx[0] ?? 0;
    weights[0] = 1;
    return { indices, weights };
  }
  sorted.forEach(([bone, w], i) => {
    indices[i] = bone;
    weights[i] = w / sum;
  });
  return { indices, weights };
}

/**
 * Interpolating 1→4 midpoint subdivision, skin-weight-safe.
 * Pure: returns a new geometry; input untouched. `levels` clamped
 * 0..3 (each level ×4 triangles — cost is explicit, never silent).
 * Non-indexed geometry subdivides per-triangle (no shared edges).
 */
export function subdivideWeighted(
  geo: THREE.BufferGeometry,
  levels: number,
): THREE.BufferGeometry {
  const lv = Math.max(0, Math.min(3, Math.round(levels)));
  if (lv === 0) return geo.clone();
  let current = geo;
  for (let level = 0; level < lv; level++) {
    current = subdivideOnce(current);
  }
  return current;
}

function subdivideOnce(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const srcIndex = geo.getIndex();
  const indexed = Boolean(srcIndex);
  const triCount = srcIndex ? srcIndex.count / 3 : Math.floor(pos.count / 3);
  const tri = (t: number, k: number) =>
    srcIndex ? srcIndex.getX(t * 3 + k) : t * 3 + k;

  // attribute writers: positions array first, then every other
  // attribute lerped at edge midpoints (skinIndex handled specially)
  const attrNames = Object.keys(geo.attributes);
  const outArrays = new Map<string, Float32Array>();
  const skinIndexOut = new Uint16Array((pos.count + triCount * 3) * 4);
  const skinWeightOut = new Float32Array((pos.count + triCount * 3) * 4);
  const hasSkin = attrNames.includes("skinIndex") && attrNames.includes("skinWeight");
  for (const name of attrNames) {
    if (name === "skinIndex" || name === "skinWeight") continue;
    const attr = geo.getAttribute(name) as THREE.BufferAttribute;
    outArrays.set(name, new Float32Array((pos.count + triCount * 3) * attr.itemSize));
  }
  const copyVert = (dst: number, srcV: number) => {
    for (const [name, arr] of outArrays) {
      const attr = geo.getAttribute(name) as THREE.BufferAttribute;
      for (let k = 0; k < attr.itemSize; k++) arr[dst * attr.itemSize + k] = attr.getComponent(srcV, k);
    }
    if (hasSkin) {
      const si = geo.getAttribute("skinIndex") as THREE.BufferAttribute;
      const sw = geo.getAttribute("skinWeight") as THREE.BufferAttribute;
      for (let k = 0; k < 4; k++) {
        skinIndexOut[dst * 4 + k] = si.getComponent(srcV, k);
        skinWeightOut[dst * 4 + k] = sw.getComponent(srcV, k);
      }
    }
  };
  for (let i = 0; i < pos.count; i++) copyVert(i, i);

  const siAttr = hasSkin ? (geo.getAttribute("skinIndex") as THREE.BufferAttribute) : null;
  const swAttr = hasSkin ? (geo.getAttribute("skinWeight") as THREE.BufferAttribute) : null;
  const readSkin = (vi: number) => ({
    idx: [0, 1, 2, 3].map((k) => siAttr?.getComponent(vi, k) ?? 0),
    w: [0, 1, 2, 3].map((k) => swAttr?.getComponent(vi, k) ?? 0),
  });

  let nextVert = pos.count;
  const edgeMid = new Map<string, number>();
  const midpoint = (a: number, b: number): number => {
    const key = indexed ? `${Math.min(a, b)}_${Math.max(a, b)}` : "";
    if (indexed) {
      const hit = edgeMid.get(key);
      if (hit !== undefined) return hit;
    }
    const dst = nextVert++;
    for (const [name, arr] of outArrays) {
      const attr = geo.getAttribute(name) as THREE.BufferAttribute;
      for (let k = 0; k < attr.itemSize; k++) {
        arr[dst * attr.itemSize + k] =
          (attr.getComponent(a, k) + attr.getComponent(b, k)) * 0.5;
      }
    }
    if (hasSkin) {
      const sa = readSkin(a), sb = readSkin(b);
      const blended = blendSkinMidpoint(sa.idx, sa.w, sb.idx, sb.w);
      for (let k = 0; k < 4; k++) {
        skinIndexOut[dst * 4 + k] = blended.indices[k];
        skinWeightOut[dst * 4 + k] = blended.weights[k];
      }
    }
    if (indexed) edgeMid.set(key, dst);
    return dst;
  };

  const indices: number[] = [];
  for (let t = 0; t < triCount; t++) {
    const a = tri(t, 0), b = tri(t, 1), c = tri(t, 2);
    const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
    // 1→4 split: three corner tris + the inverted centre tri
    indices.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }

  const out = new THREE.BufferGeometry();
  for (const [name, arr] of outArrays) {
    const itemSize = (geo.getAttribute(name) as THREE.BufferAttribute).itemSize;
    out.setAttribute(name, new THREE.BufferAttribute(arr.slice(0, nextVert * itemSize), itemSize));
  }
  if (hasSkin) {
    out.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndexOut.slice(0, nextVert * 4), 4));
    out.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeightOut.slice(0, nextVert * 4), 4));
  }
  out.setIndex(indices);
  return out;
}

/** Subdivided-source cache: shell sources are shared across pieces
 * in a render, so each (source, levels) subdivides once. Templates
 * are cloned before extraction mutates them (smooth/offset). */
const subdividedCache = new WeakMap<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
function subdividedSource(
  geo: THREE.BufferGeometry,
  levels: number,
): THREE.BufferGeometry {
  let byLevel = subdividedCache.get(geo);
  if (!byLevel) {
    byLevel = new Map();
    subdividedCache.set(geo, byLevel);
  }
  let template = byLevel.get(levels);
  if (!template) {
    template = subdivideWeighted(geo, levels);
    byLevel.set(levels, template);
  }
  return template.clone();
}

/**
 * Extract a body-derived shell: triangles whose vertices' cover value
 * (from `cover(pos, dominantBone)`, 0..1 with smooth ramps) clears
 * 0.5, smoothed then offset along normals. Geometry stays in bind
 * space with original skin weights — bind to the body skeleton and
 * it poses for free. Returns one geometry per source mesh.
 * `opts.subdivide` (levels 0..3, default 0 = legacy) subdivides the
 * source skin-weight-safely BEFORE the mask is evaluated, so cut
 * edges resolve finer than the base triangulation.
 */
export function extractShellGeometries(
  sources: ShellSource[],
  cover: (pos: THREE.Vector3, dominantBone: string) => number,
  offsetDist: number,
  smoothIters = 2,
  edgeThreshold = 0.5,
  opts: { subdivide?: number } = {},
): { geo: THREE.BufferGeometry; bindMatrix: THREE.Matrix4 }[] {
  const out: { geo: THREE.BufferGeometry; bindMatrix: THREE.Matrix4 }[] = [];
  const v = new THREE.Vector3();
  const subdivide = Math.max(0, Math.min(3, Math.round(opts.subdivide ?? 0)));
  for (const src of sources) {
    const geo = subdivide > 0 ? subdividedSource(src.geo, subdivide) : src.geo.clone();
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    const nor = geo.getAttribute("normal") as THREE.BufferAttribute | null;
    const skinIndex = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
    const skinWeight = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
    if (!pos || !skinIndex || !skinWeight) continue;
    // dominant bone name per vertex
    const domBone: string[] = new Array(pos.count);
    const coverVal = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      let dom = -1, domW = -1;
      for (let k = 0; k < skinIndex.itemSize; k++) {
        const w = skinWeight.getComponent(i, k);
        if (w > domW) { domW = w; dom = skinIndex.getComponent(i, k); }
      }
      domBone[i] = src.boneNames[dom] ?? "";
      v.fromBufferAttribute(pos, i);
      coverVal[i] = cover(v, domBone[i]);
    }
    smoothPositions(geo, smoothIters, 0.45);
    if (nor) {
      const arr = pos.array as Float32Array;
      const nArr = nor.array as Float32Array;
      for (let i = 0; i < pos.count; i++) {
        const d = offsetDist * (0.45 + 0.55 * coverVal[i]);
        arr[i * 3] += nArr[i * 3] * d;
        arr[i * 3 + 1] += nArr[i * 3 + 1] * d;
        arr[i * 3 + 2] += nArr[i * 3 + 2] * d;
      }
      pos.needsUpdate = true;
    }
    const srcIndex = geo.getIndex();
    const triCount = srcIndex ? srcIndex.count / 3 : pos.count / 3;
    const kept: number[] = [];
    for (let t = 0; t < triCount; t++) {
      const a = srcIndex ? srcIndex.getX(t * 3) : t * 3;
      const b = srcIndex ? srcIndex.getX(t * 3 + 1) : t * 3 + 1;
      const c = srcIndex ? srcIndex.getX(t * 3 + 2) : t * 3 + 2;
      if (Math.min(coverVal[a], coverVal[b], coverVal[c]) > edgeThreshold) kept.push(a, b, c);
    }
    if (!kept.length) continue;
    geo.setIndex(kept);
    geo.computeVertexNormals();
    out.push({ geo, bindMatrix: src.bindMatrix });
  }
  return out;
}

/** Tapered profile sweep: tube along points with per-point radius and
 * elliptical section (ySquash). For mustaches, grips, pouch bodies. */
export function profileSweep(
  points: THREE.Vector3[],
  radii: number[],
  radialSegs = 10,
  ySquash = 0.65,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  const n2 = new THREE.Vector3();
  const ringStart: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    tangent.subVectors(next, prev).normalize();
    n1.crossVectors(tangent, up);
    if (n1.lengthSq() < 1e-6) n1.set(1, 0, 0);
    n1.normalize();
    n2.crossVectors(n1, tangent).normalize();
    ringStart.push(positions.length / 3);
    const r = radii[i];
    for (let s = 0; s <= radialSegs; s++) {
      const a = (s / radialSegs) * Math.PI * 2;
      const off = n1
        .clone()
        .multiplyScalar(Math.cos(a) * r)
        .add(n2.clone().multiplyScalar(Math.sin(a) * r * ySquash));
      positions.push(p.x + off.x, p.y + off.y, p.z + off.z);
    }
    // end caps as centre points
    if (i === 0 || i === points.length - 1) {
      positions.push(p.x, p.y, p.z);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < points.length - 1; i++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = ringStart[i] + s;
      const b = a + 1;
      const c = ringStart[i + 1] + s;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  // caps: first ring centre index = ringStart[0]+stride, last likewise
  const firstCentre = ringStart[0] + stride;
  const lastCentre = ringStart[points.length - 1] + stride;
  for (let s = 0; s < radialSegs; s++) {
    indices.push(firstCentre, ringStart[0] + s + 1, ringStart[0] + s);
    const lr = ringStart[points.length - 1];
    indices.push(lastCentre, lr + s, lr + s + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/* ---- surface-projected seams ----
 * Seams follow the body surface: curve targets are projected onto
 * the nearest surface vertex of the relevant bone region, so tubes
 * hug the skin in any pose (born from the shell, never floating). */

export function projectToSurface(
  sources: ShellSource[],
  bones: Set<string>,
  target: THREE.Vector3,
): THREE.Vector3 | null {
  // Phase C: BVH closest-point query (was a linear vertex scan).
  // Returns a point ON the nearest qualifying triangle.
  return closestPointOnSurface(sources, bones, target)?.point ?? null;
}

/** Bones the bodysuit must NOT cover (head, hands/fingers, feet stay
 * bare). Quaternius finger bones are index_/middle_/ring_/pinky_ +
 * thumb_, with _leaf tips — all excluded here. */
export const BARE_BONE_RE =
  /(^head$|^neck_01$|^hand_|^foot_|finger|thumb|ball|^(index|middle|ring|pinky)_|_leaf)/i;

/**
 * Bone-weighted bodysuit geometry: clone of the body mesh, inflated
 * along bind-space normals, keeping only triangles whose vertices are
 * (mostly) weighted to torso/limb bones. Coverage follows the pose by
 * construction — no world-space clip planes (the old y<1.6 plane cut
 * the raised sleeve mid-forearm and speckled wherever the 1.015×
 * origin-scale shell z-fought the skin).
 */
export function bodysuitGeometry(
  src: THREE.BufferGeometry,
  skeleton: THREE.Skeleton,
  inflation: number,
  topCut?: (pos: THREE.Vector3, domBone: string) => number,
): THREE.BufferGeometry {
  const geo = src.clone();
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const nor = geo.getAttribute("normal") as THREE.BufferAttribute | null;
  // topCut cover is evaluated on the PRE-inflation surface (the
  // anatomical boundary), so compute it before offsetting
  let cutCover: Float32Array | null = null;
  if (topCut) {
    const si0 = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
    const sw0 = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
    cutCover = new Float32Array(pos.count).fill(1);
    if (si0 && sw0) {
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        let dom = -1, domW = -1;
        for (let k = 0; k < si0.itemSize; k++) {
          const w = sw0.getComponent(i, k);
          if (w > domW) { domW = w; dom = si0.getComponent(i, k); }
        }
        v.fromBufferAttribute(pos, i);
        cutCover[i] = topCut(v, skeleton.bones[dom]?.name ?? "");
      }
    }
  }
  if (nor) {
    const arr = pos.array as Float32Array;
    const nArr = nor.array as Float32Array;
    for (let i = 0; i < arr.length; i++) arr[i] += nArr[i] * inflation;
    pos.needsUpdate = true;
  }
  const skinIndex = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
  const skinWeight = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
  if (!skinIndex || !skinWeight) return geo;
  const excluded = new Set<number>();
  skeleton.bones.forEach((b, i) => {
    if (BARE_BONE_RE.test(b.name)) excluded.add(i);
  });
  const itemSize = skinIndex.itemSize;
  const exclWeight = (v: number) => {
    let w = 0;
    for (let k = 0; k < itemSize; k++) {
      if (excluded.has(skinIndex.getComponent(v, k))) {
        w += skinWeight.getComponent(v, k);
      }
    }
    return w;
  };
  const srcIndex = geo.getIndex();
  const triCount = srcIndex ? srcIndex.count / 3 : pos.count / 3;
  const kept: number[] = [];
  for (let t = 0; t < triCount; t++) {
    const a = srcIndex ? srcIndex.getX(t * 3) : t * 3;
    const b = srcIndex ? srcIndex.getX(t * 3 + 1) : t * 3 + 1;
    const c = srcIndex ? srcIndex.getX(t * 3 + 2) : t * 3 + 2;
    if (exclWeight(a) < 0.22 && exclWeight(b) < 0.22 && exclWeight(c) < 0.22) {
      if (cutCover && (cutCover[a]! <= 0.5 || cutCover[b]! <= 0.5 || cutCover[c]! <= 0.5)) {
        continue;
      }
      kept.push(a, b, c);
    }
  }
  geo.setIndex(kept);
  if (topCut && cutCover) {
    // round the cut edge with BOUNDARY-ONLY smoothing: only verts
    // near the cut contour (cover ≤0.8) move, toward their kept-
    // index neighbour average. Whole-geo smoothing (the hairline
    // trick) shrinks the inflated suit through the skin at high-
    // curvature thighs/arms — restart R5 worn evidence (tan streaks).
    const adj: Set<number>[] = Array.from({ length: pos.count }, () => new Set());
    for (let i = 0; i < kept.length; i += 3) {
      const tri = [kept[i]!, kept[i + 1]!, kept[i + 2]!];
      for (const a of tri) for (const b of tri) if (a !== b) adj[a]!.add(b);
    }
    const boundary: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      if (cutCover[i]! <= 0.8 && adj[i]!.size > 0) boundary.push(i);
    }
    const arr = pos.array as Float32Array;
    const next = new Float32Array(arr);
    const avg = new THREE.Vector3();
    for (let it = 0; it < 3; it++) {
      for (const i of boundary) {
        avg.set(0, 0, 0);
        for (const nb of adj[i]!) avg.add(new THREE.Vector3().fromArray(arr, nb * 3));
        avg.multiplyScalar(1 / adj[i]!.size);
        const cur = new THREE.Vector3().fromArray(arr, i * 3).lerp(avg, 0.5);
        cur.toArray(next, i * 3);
      }
      arr.set(next);
    }
    pos.needsUpdate = true;
  }
  return geo;
}

/* ---- scoop neckline cover (restart round R5) ----
 * The bodysuit's built-in top boundary is a skin-weight accident:
 * it follows the neck/clavicle blend contour, which reads as a
 * straight, jagged line across the traps (probed boundary rel
 * spine_03: front +0.205m / sides +0.238m / back +0.178m, with
 * 8mm triangle teeth at close-up). A designed neckline is a curve:
 * cut height varies by azimuth around the neck axis — deep scoop
 * at front centre, rising over the traps at the sides, collar at
 * the back. Offsets are metres rel spine_03, scaled by
 * shoulderWidth/0.424 (the cape-collider parity convention). */
export interface NecklineParams {
  /** front-centre cut height rel spine_03 (m, default 0.155) */
  front?: number;
  /** side cut height over the traps at az 90° (m, default 0.215) */
  side?: number;
  /** back collar cut height at az 180° (m, default 0.20) */
  back?: number;
}

export function necklineCover(
  plan: MeasurementPlan,
  params: NecklineParams = {},
): (pos: THREE.Vector3, domBone: string) => number {
  const spine03 = plan.pos("spine_03") ?? new THREE.Vector3(0, 1.311, 0.007);
  const neck = plan.pos("neck_01") ?? new THREE.Vector3(0, 1.52, -0.041);
  const scale = Math.min(1.25, Math.max(0.8, plan.shoulderWidth / 0.424));
  const front = params.front ?? 0.155;
  const side = params.side ?? 0.215;
  const back = params.back ?? 0.2;
  const pts: [number, number][] = [
    [0, front],
    [30, front + (side - front) * 0.55],
    [60, front + (side - front) * 0.85],
    [90, side],
    [135, side + (back - side) * 0.6],
    [180, back],
  ];
  const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  return (p) => {
    if (p.y < spine03.y + 0.06 * scale) return 1;
    // radial fade: the designed curve governs only near the neck
    // (rad < 0.15m); by rad 0.21m the legacy bone-weight boundary
    // takes over — without the fade the azimuth cut bites bare
    // holes in the deltoid tops, whose surface sits ABOVE the
    // trap-slope curve at that azimuth (restart R5 worn evidence)
    const rad = Math.hypot(p.x - neck.x, p.z - neck.z) / scale;
    const fade = sstep(0.15, 0.21, rad);
    if (fade >= 1) return 1;
    const az = Math.abs((Math.atan2(p.x - neck.x, p.z - neck.z) * 180) / Math.PI);
    let cut = back;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a0, v0] = pts[i]!;
      const [a1, v1] = pts[i + 1]!;
      if (az >= a0 && az <= a1) {
        const t = a1 > a0 ? (az - a0) / (a1 - a0) : 0;
        cut = v0 + (v1 - v0) * (t * t * (3 - 2 * t));
        break;
      }
    }
    const cutY = spine03.y + cut * scale;
    const cutCover = sstep(cutY + 0.008, cutY - 0.008, p.y);
    return cutCover + (1 - cutCover) * fade;
  };
}

/* ---- garment engine (Phase C.1) ----
 * buildGarment(plan, spec): cover-mask shells + rims over a
 * z-fight-safe layer ladder. `layer` rungs stack garments above the
 * bodysuit (rung 0) without z-fighting: effective offset =
 * spec.offset + layer * LAYER_OFFSET_STEP. Rim shells run the same
 * mask at a lower edge threshold + slightly lower offset, so a hem
 * band extends past the main shell edge (thickness illusion at the
 * cut, hidden underneath in the overlap). */

export const LAYER_OFFSET_STEP = 0.0035;

export interface GarmentSpec {
  /** cover mask: (bind-space pos, dominant bone) -> 0..1 */
  mask: (pos: THREE.Vector3, domBone: string) => number;
  /** base normal offset in metres (before layer ladder) */
  offset: number;
  /** layer ladder rung (0 = directly on skin) */
  layer?: number;
  /** Laplacian smoothing iterations in extraction (default 2) */
  smoothing?: number;
  /** cover threshold for kept triangles (default 0.5) */
  edgeThreshold?: number;
  /** >0 builds rim shells at edgeThreshold - rimWidth */
  rimWidth?: number;
  /** rim offset multiplier vs main shell (default 0.85) */
  rimOffsetScale?: number;
  /** "bodysuit": bone-weighted inflated clone per source instead of
   * a cover shell (mask ignored; offset = inflation) */
  kind?: "shell" | "bodysuit";
  /** bodysuit-kind only: extra cover filter (0..1) evaluated on the
   * pre-inflation surface; triangles with any vert ≤0.5 are cut
   * (neckline scoops — see necklineCover). Undefined = legacy. */
  topCut?: (pos: THREE.Vector3, domBone: string) => number;
  /** skin-weight-safe subdivision levels (0..3, default 0 = legacy
   * behaviour). Applied to the source before mask evaluation:
   * finer cut edges, ×4 triangles per level. */
  subdivide?: number;
  /** post-extraction Laplacian smoothing iterations over the kept
   * shells (default 0 = legacy). Rounds mask-cut boundary teeth at
   * triangle scale (restart R8; the hair-mass component proved the
   * mechanism — subdivision alone plateaus). Weld-aware via
   * `smoothPositions`. */
  boundarySmooth?: number;
}

export interface GarmentShell {
  geo: THREE.BufferGeometry;
  bindMatrix: THREE.Matrix4;
}

export interface GarmentBuild {
  shells: GarmentShell[];
  rimShells: GarmentShell[];
}

export function layerOffset(spec: GarmentSpec): number {
  return spec.offset + (spec.layer ?? 0) * LAYER_OFFSET_STEP;
}

export function buildGarment(
  plan: MeasurementPlan,
  spec: GarmentSpec,
): GarmentBuild {
  const eff = layerOffset(spec);
  const smoothing = spec.smoothing ?? 2;
  const edge = spec.edgeThreshold ?? 0.5;
  if (spec.kind === "bodysuit") {
    const skeleton = plan.skeleton;
    if (!skeleton) return { shells: [], rimShells: [] };
    const sub = Math.max(0, Math.min(3, Math.round(spec.subdivide ?? 0)));
    const shells: GarmentShell[] = plan.sources.map((src) => ({
      geo: bodysuitGeometry(
        sub > 0 ? subdividedSource(src.geo, sub) : src.geo,
        skeleton,
        eff,
        spec.topCut,
      ),
      bindMatrix: src.bindMatrix,
    }));
    if (spec.boundarySmooth && spec.boundarySmooth > 0) {
      for (const sh of shells) smoothPositions(sh.geo, spec.boundarySmooth, 0.5);
    }
    return { shells, rimShells: [] };
  }
  const shells = extractShellGeometries(plan.sources, spec.mask, eff, smoothing, edge, {
    subdivide: spec.subdivide,
  });
  if (spec.boundarySmooth && spec.boundarySmooth > 0) {
    for (const sh of shells) smoothPositions(sh.geo, spec.boundarySmooth, 0.5);
  }
  const rimShells =
    spec.rimWidth && spec.rimWidth > 0
      ? extractShellGeometries(
          plan.sources,
          spec.mask,
          eff * (spec.rimOffsetScale ?? 0.85),
          smoothing,
          Math.max(0.05, edge - spec.rimWidth),
          { subdivide: spec.subdivide },
        )
      : [];
  return { shells, rimShells };
}

/**
 * Surface seam curve: targets are projected onto the BVH body
 * surface, then lifted along the surface normal by `surfaceLift`
 * so the tube rides ON the garment layer above it (Phase B seams
 * were buried under the inflated bodysuit: tube centre on raw skin
 * + radius 0.0042 < suit inflation 0.006). Seams for a bodysuit pass
 * lift = suitInflation + tubeR * 0.35.
 */
export function seamCurveGeometry(
  plan: MeasurementPlan,
  bones: Set<string>,
  targets: THREE.Vector3[],
  tubeR: number,
  surfaceLift: number,
): THREE.TubeGeometry | null {
  const pts: THREE.Vector3[] = [];
  for (const t of targets) {
    const hit = closestPointOnSurface(plan.sources, bones, t);
    if (hit) pts.push(hit.point.clone().addScaledVector(hit.normal, surfaceLift));
  }
  if (pts.length < 2) return null;
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, tubeR, 6);
}

/**
 * Surface-projected ribbon trim strip (nextgen-2 T3.2; Research A §D.4 —
 * the game-industry trim-sheet technique). A flat strip following the
 * seam curve: left/right verts offset along the surface side vector
 * then RE-PROJECTED onto the surface via BVH (conformance guaranteed
 * even around curvature, unlike naive offsetting), lifted uniformly.
 * UVs: u = arc length in metres (world-scale stitch period via texture
 * repeat), v = across (0..1). Ends taper in width. Mount-local like
 * the tube path (callers translate by -mount before BoneMount).
 * Returns null on degenerate input so callers keep the sunk tube.
 */
export function seamRibbonGeometry(
  plan: MeasurementPlan,
  bones: Set<string>,
  targets: THREE.Vector3[],
  opts: { width?: number; surfaceLift?: number; samples?: number } = {},
): THREE.BufferGeometry | null {
  // Content-hash cache (T4.1); caller translates the result, so hits
  // hand out clones and the master stays pristine.
  const key = hashParts([
    // Content fingerprint, not geo.uuid (per-load random — disk
    // bake persistence needs cross-restart-stable keys, F2.4).
    plan.sources.map((s) => geometryFingerprint(s.geo)).join(","),
    [...bones].sort().join(","),
    targets.map(vecKey).join(";"),
    opts.width ?? 0.011,
    opts.surfaceLift ?? 0.0072,
    opts.samples ?? 28,
  ]);
  const hit = ribbonBakeCache.get(key);
  if (hit) return hit.clone();
  const built = seamRibbonGeometryUncached(plan, bones, targets, opts);
  if (built) ribbonBakeCache.set(key, built.clone());
  return built;
}

export function seamRibbonGeometryUncached(
  plan: MeasurementPlan,
  bones: Set<string>,
  targets: THREE.Vector3[],
  opts: { width?: number; surfaceLift?: number; samples?: number } = {},
): THREE.BufferGeometry | null {
  const width = opts.width ?? 0.011;
  const lift = opts.surfaceLift ?? 0.0072;
  const samples = Math.max(8, Math.round(opts.samples ?? 28));
  const hits = targets
    .map((t) => closestPointOnSurface(plan.sources, bones, t))
    .filter((h): h is NonNullable<typeof h> => h != null);
  if (hits.length < 2) return null;
  const centrePts = hits.map((h) => h.point.clone().addScaledVector(h.normal, lift));
  const curve = new THREE.CatmullRomCurve3(centrePts);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const centre = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  let arc = 0;
  let prev: THREE.Vector3 | null = null;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    curve.getPoint(t, centre);
    curve.getTangent(t, tangent);
    if (tangent.lengthSq() < 1e-12) tangent.set(0, 1, 0);
    tangent.normalize();
    // surface normal at this curve point (re-hit, offset-proof)
    const hit = closestPointOnSurface(plan.sources, bones, centre);
    const normal = hit ? hit.normal.clone() : new THREE.Vector3(0, 0, 1);
    side.crossVectors(normal, tangent);
    if (side.lengthSq() < 1e-12) side.set(1, 0, 0);
    side.normalize();
    if (prev) arc += centre.distanceTo(prev);
    prev = centre.clone();
    // taper width at both ends (last 10% each side, floor 25%)
    const endT = Math.min(t, 1 - t);
    const taper = endT < 0.1 ? 0.25 + 0.75 * (endT / 0.1) : 1;
    const half = (width / 2) * taper;
    for (const sgn of [-1, 1]) {
      const probe = centre.clone().addScaledVector(side, sgn * half);
      const h2 = closestPointOnSurface(plan.sources, bones, probe);
      const p = h2 ? h2.point.clone().addScaledVector(h2.normal, lift) : probe;
      const n = h2 ? h2.normal : normal;
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(arc, sgn < 0 ? 0 : 1);
    }
    if (i > 0) {
      const a = (i - 1) * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** Dominant bone name per vertex (skinIndex slots -> skeleton names). */
function dominantBoneNames(
  geo: THREE.BufferGeometry,
  skeleton: THREE.Skeleton,
): string[] {
  const si = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
  const sw = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const names: string[] = new Array(pos.count).fill("");
  if (!si || !sw) return names;
  for (let i = 0; i < pos.count; i++) {
    let dom = -1, domW = -1;
    for (let k = 0; k < si.itemSize; k++) {
      const w = sw.getComponent(i, k);
      if (w > domW) { domW = w; dom = si.getComponent(i, k); }
    }
    names[i] = skeleton.bones[dom]?.name ?? "";
  }
  return names;
}

/**
 * Panel detail as vertex colours on the bodysuit (Phase C.6
 * vertex-color channel): abs panel rows alternate shade, centre
 * groove darkens. Everything else stays white (multiplier 1) so
 * the suit colour is untouched outside the abs region.
 */
export function panelVertexColors(
  geo: THREE.BufferGeometry,
  skeleton: THREE.Skeleton,
  plan: MeasurementPlan,
): THREE.BufferGeometry {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const domBone = dominantBoneNames(geo, skeleton);
  const pelvis = plan.pos("pelvis") ?? new THREE.Vector3(0, 0.949, -0.043);
  const spine03 = plan.pos("spine_03") ?? new THREE.Vector3(0, 1.311, 0.007);
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let shade = 1;
    const dom = domBone[i];
    const isFrontTorso =
      (dom === "spine_01" || dom === "spine_02" || dom === "pelvis") &&
      v.y > pelvis.y - 0.02 &&
      v.y < spine03.y &&
      v.z > pelvis.z + 0.02;
    if (isFrontTorso) {
      const row = Math.floor(Math.max(0, v.y - pelvis.y) / 0.075);
      shade = row % 2 === 0 ? 1 : 0.9;
      if (Math.abs(v.x) < 0.012) shade = Math.min(shade, 0.82);
    }
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

/* ---- parametric azimuth-loft band (round-2 system review) ----
 * A belt band lofted from body cross-section curves: for each
 * azimuth around the pelvis axis and each height row, cast outward
 * to the BVH body surface, take the hit point + barycentric skin
 * blend, lift along the surface normal. The grid is OURS (chosen
 * azimuth/row counts), so no body-mesh triangle — however long,
 * however creased — can spike through the band edge. This removes
 * the hip-crease spike class that shell-mask tweaks (ramps,
 * thresholds, thigh guards, smoothing) only traded shapes of
 * across round-2 loops 5–9. Technique: garment-from-sections
 * lofts (CAD/Graphics 2009; 3DBODY belt methodology 2024) —
 * cross-section curves connected by lofting, here sampled
 * directly off the measured body instead of a parametric torso. */

export interface LoftBandSpec {
  /** axis point (pelvis rest position, bind space) */
  centre: THREE.Vector3;
  /** absolute bind-space heights of the band's bottom/top rows */
  yBottom: number;
  yTop: number;
  /** normal offset off the body surface (m) */
  offset: number;
  /** bones whose triangles qualify for the surface cast */
  bones: Set<string>;
  /** azimuth segments around the axis (default 64) */
  azimuthSegs?: number;
  /** row intervals bottom→top (default 3 → 4 rings) */
  rows?: number;
  /** initial cast-target distance from the axis (default 0.35;
   * refined toward the ray∩surface point in 3 iterations) */
  rayLength?: number;
}

/**
 * Build a skinned loft band in bind space. Skin indices are BODY
 * skeleton indices (source slots remapped by bone name, top-4,
 * renormalised); bind with the body skeleton + identity matrix.
 * Returns null only if the plan has no sources.
 */
export function loftBandGeometry(
  plan: MeasurementPlan,
  spec: LoftBandSpec,
): THREE.BufferGeometry | null {
  if (!plan.sources.length) return null;
  const azimuthSegs = Math.max(8, Math.round(spec.azimuthSegs ?? 64));
  const rows = Math.max(1, Math.round(spec.rows ?? 3));
  const rayLength = spec.rayLength ?? 0.35;
  const cols = azimuthSegs + 1; // wrap column duplicated for clean grid
  const vertCount = cols * (rows + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const skinIndex = new Uint16Array(vertCount * 4);
  const skinWeight = new Float32Array(vertCount * 4);
  const target = new THREE.Vector3();
  const axisPoint = new THREE.Vector3();

  const writeSkin = (vi: number, merged: Map<number, number>) => {
    const sorted = [...merged.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = sorted.reduce((s, [, w]) => s + w, 0);
    const pelvisIdx = Math.max(0, plan.bodyBoneIndex("pelvis"));
    if (sum <= 1e-9 || !sorted.length) {
      skinIndex[vi * 4] = pelvisIdx;
      skinWeight[vi * 4] = 1;
      return;
    }
    sorted.forEach(([bone, w], k) => {
      skinIndex[vi * 4 + k] = bone;
      skinWeight[vi * 4 + k] = w / sum;
    });
  };

  for (let j = 0; j <= rows; j++) {
    const y = spec.yBottom + (spec.yTop - spec.yBottom) * (j / rows);
    for (let i = 0; i < cols; i++) {
      const vi = j * cols + i;
      const theta = (i / azimuthSegs) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
      axisPoint.set(spec.centre.x, y, spec.centre.z);
      target.copy(axisPoint).addScaledVector(dir, rayLength);
      // Closest-point to a FAR target collapses onto the silhouette
      // ridge (insensitive to row height — measured round-2 review:
      // identical points across rows). Refine: re-aim the target
      // 15mm beyond the hit along the ray and re-query; the fixed
      // point is the horizontal ray∩surface intersection we want.
      let hit = closestPointOnSurface(plan.sources, spec.bones, target);
      for (let iter = 0; hit && iter < 3; iter++) {
        const along = hit.point.clone().sub(axisPoint).dot(dir);
        target.copy(axisPoint).addScaledVector(dir, along + 0.015);
        const refined = closestPointOnSurface(plan.sources, spec.bones, target);
        if (!refined) break;
        hit = refined;
      }
      let px: number, py: number, pz: number, nx: number, ny: number, nz: number;
      const merged = new Map<number, number>();
      if (hit) {
        const p = hit.point.clone().addScaledVector(hit.normal, spec.offset);
        px = p.x; py = p.y; pz = p.z;
        nx = hit.normal.x; ny = hit.normal.y; nz = hit.normal.z;
        if (hit.skinBySourceBone && hit.source) {
          for (const [slot, w] of hit.skinBySourceBone) {
            const name = hit.source.boneNames[slot] ?? "";
            const bodyIdx = plan.bodyBoneIndex(name);
            if (bodyIdx < 0) continue;
            merged.set(bodyIdx, (merged.get(bodyIdx) ?? 0) + w);
          }
        }
      } else {
        // unreachable on a real body; keep the grid finite regardless
        px = spec.centre.x + dir.x * 0.19;
        py = y + spec.offset;
        pz = spec.centre.z + dir.z * 0.19;
        nx = dir.x; ny = 0; nz = dir.z;
      }
      positions[vi * 3] = px; positions[vi * 3 + 1] = py; positions[vi * 3 + 2] = pz;
      normals[vi * 3] = nx; normals[vi * 3 + 1] = ny; normals[vi * 3 + 2] = nz;
      writeSkin(vi, merged);
    }
  }

  // One light azimuth smoothing pass (cyclic, λ=0.3): adjacent
  // casts can land on different body triangles across a crease,
  // kinking the grid. The chord cut is sub-mm at this spacing and
  // the band rides `offset` proud of the surface regardless.
  {
    const smoothed = new Float32Array(positions);
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < azimuthSegs; i++) {
        const vi = j * cols + i;
        const prev = j * cols + ((i - 1 + azimuthSegs) % azimuthSegs);
        const next = j * cols + ((i + 1) % azimuthSegs);
        for (let k = 0; k < 3; k++) {
          smoothed[vi * 3 + k] =
            positions[vi * 3 + k] +
            0.3 * (0.5 * (positions[prev * 3 + k] + positions[next * 3 + k]) - positions[vi * 3 + k]);
        }
      }
      // wrap column mirrors column 0 exactly
      const last = j * cols + azimuthSegs;
      const first = j * cols;
      smoothed[last * 3] = smoothed[first * 3];
      smoothed[last * 3 + 1] = smoothed[first * 3 + 1];
      smoothed[last * 3 + 2] = smoothed[first * 3 + 2];
    }
    positions.set(smoothed);
  }

  const indices: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < azimuthSegs; i++) {
      const aIdx = j * cols + i;
      const bIdx = aIdx + 1;
      const cIdx = aIdx + cols;
      const dIdx = cIdx + 1;
      indices.push(aIdx, cIdx, bIdx, bIdx, cIdx, dIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  geo.setIndex(indices);
  return geo;
}

/* ---- trunks / shorts layer (round-3 generation gap) ----
 * A shorts shell over the hip + upper-thigh region, worn OVER a
 * bodysuit (briefs-over-tights layering). Pure spec builder so the
 * mask is probeable numerically before any render (probe-first
 * doctrine): pelvis/spine_01 verts ring the waistband; thigh verts
 * are cut by an axis-fraction hem whose height varies by radial
 * direction — front centre drops lowest (brief point), inner thigh
 * cuts highest, back sits between. Any future hero's
 * trunks/briefs/shorts reuse this spec with different params. */

export interface TrunksParams {
  /** waistband top rel pelvis.y (default 0.05, under the belt) */
  top?: number;
  /** hem axis fraction down the thigh (default 0.30) */
  dropFrac?: number;
  /** front-centre hem extension as axis fraction (default 0.12) */
  frontBoost?: number;
  /** inner-thigh hem rise as axis fraction (default 0.06) */
  innerRise?: number;
  /** back hem rise as axis fraction (default 0.03) */
  backRise?: number;
}

export function trunksGarmentSpec(
  plan: MeasurementPlan,
  params: TrunksParams = {},
): GarmentSpec {
  const top = params.top ?? 0.05;
  const dropFrac = params.dropFrac ?? 0.3;
  const frontBoost = params.frontBoost ?? 0.12;
  const innerRise = params.innerRise ?? 0.06;
  const backRise = params.backRise ?? 0.03;
  const pelvis = plan.pos("pelvis") ?? new THREE.Vector3(0, 0.949, -0.043);
  const thighs: Record<string, { origin: THREE.Vector3; axis: THREE.Vector3; len: number; sign: number }> = {};
  for (const side of ["r", "l"] as const) {
    const origin = plan.pos(`thigh_${side}`);
    const calf = plan.pos(`calf_${side}`);
    if (!origin || !calf) continue;
    const axis = calf.clone().sub(origin);
    const len = axis.length();
    if (len < 1e-6) continue;
    axis.normalize();
    thighs[`thigh_${side}`] = { origin, axis, len, sign: Math.sign(origin.x) || 1 };
  }
  const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const rel = new THREE.Vector3();
  const radial = new THREE.Vector3();
  return {
    mask: (p, dom) => {
      if (dom === "pelvis" || dom === "spine_01") {
        const relY = p.y - pelvis.y;
        return sstep(top + 0.018, top - 0.018, relY);
      }
      const th = thighs[dom];
      if (!th) return 0;
      rel.subVectors(p, th.origin);
      const along = rel.dot(th.axis);
      const t = along / th.len;
      radial.copy(rel).addScaledVector(th.axis, -along);
      const rl = radial.length();
      if (rl < 1e-6) return 0;
      radial.divideScalar(rl);
      const frontness = radial.z;
      const innerness = -th.sign * radial.x;
      const hemT =
        dropFrac +
        frontBoost * Math.pow(Math.max(0, frontness), 1.5) -
        innerRise * Math.max(0, innerness) -
        backRise * Math.max(0, -frontness);
      return sstep(hemT + 0.025, hemT - 0.025, t);
    },
    // layer rung 1 above the bodysuit (0.006); belt loft rides 0.012
    // so the belt still covers the trunks waistband top edge.
    offset: 0.004,
    layer: 1,
    smoothing: 2,
    edgeThreshold: 0.45,
    // Probe verdicts (loops 1-2): subdivide 3 halves the hem
    // stair-step (maxEdge 18.7mm -> 9.4mm). NO rim shell: the rim at
    // 0.85x offset rides only ~0.4mm over the bodysuit (inflation
    // 6mm) and rendered as dangling fringe strips + blue slits at
    // the hem (loop-1 front/torso renders) — the clean main-shell
    // edge reads better than a thickness illusion.
    subdivide: 3,
  };
}

/* ---- knee-boot shells (round-2, extracted round-3) ----
 * Conforming calf-shaft + foot shells. Extracted from
 * ProceduralBoot into a pure spec builder (loop-2 boot-poke probe):
 * `smoothing` and `lift` are params so a future hero can trade the
 * Laplacian shrink (which pulls the shell toward the skin at the
 * calf bulge, letting an inflated bodysuit poke through) against
 * edge softness — defaults preserve the round-2 behaviour exactly. */

export interface BootParams {
  /** axis fraction where the shaft top starts (0 = knee joint) */
  shaft?: number;
  /** Laplacian smoothing iterations (default 3 legacy) */
  smoothing?: number;
  /** extra normal offset in metres (default 0 legacy) */
  lift?: number;
  /** front-centre shaft-top point rise, axis fraction (default 0
   * legacy): front verts start the shaft this much nearer the knee,
   * fading quadratically around the sides (scalloped boot top) */
  topPoint?: number;
  /** skin-weight-safe subdivision levels for a finer shaft-top
   * edge (default 0 legacy) */
  subdivide?: number;
  /** rim shell width (default 0.16 legacy); 0 = clean main-shell
   * top edge only (rim teeth at a coloured shaft top, loop-4) */
  rim?: number;
  /** post-extraction boundary smoothing iterations (default 0 legacy;
   * scorer round: rounds the jagged mask-cut shaft-top edge — the
   * boot analogue of the bodysuit boundarySmooth win, R8) */
  boundarySmooth?: number;
}

export function bootGarmentSpec(
  plan: MeasurementPlan,
  side: "l" | "r",
  params: BootParams = {},
): GarmentSpec | null {
  const knee = plan.pos(`calf_${side}`);
  const ankle = plan.pos(`foot_${side}`);
  if (!knee || !ankle) return null;
  const shaft = params.shaft ?? 0.06;
  const axisDir = ankle.clone().sub(knee);
  const len = axisDir.length();
  axisDir.normalize();
  const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const topPoint = params.topPoint ?? 0;
  return {
    mask: (p, dom) => {
      if (dom === `calf_${side}`) {
        const rel = p.clone().sub(knee);
        const t = rel.dot(axisDir) / len;
        let topT = shaft;
        if (topPoint > 0) {
          const radial = rel.clone().addScaledVector(axisDir, -t * len);
          const rl = radial.length();
          const frontness = rl > 1e-6 ? radial.z / rl : 0;
          topT = shaft - topPoint * Math.pow(Math.max(0, frontness), 2);
        }
        // extend past the ankle (t>1) so heel-back verts stay
        // covered (loop2 heel skin poke, round-2)
        return sstep(topT - 0.03, topT + 0.05, t) * sstep(1.2, 1.05, t);
      }
      if (dom === `foot_${side}` || dom === `ball_${side}`) return 1;
      return 0;
    },
    offset: 0.0055 + (params.lift ?? 0),
    layer: 1,
    smoothing: params.smoothing ?? 3,
    edgeThreshold: 0.4,
    rimWidth: params.rim ?? 0.16,
    subdivide: params.subdivide ?? 0,
    boundarySmooth: params.boundarySmooth ?? 0,
  };
}

/* ---- named rig-mesh tint (round-3 bare-face gap, redesigned
 * loop 5) ----
 * Both base bodies carry a separate white "Eyebrows" mesh
 * (0-4.4mm proud of skin, white untextured material — probe
 * loops 3-5) that glares on any bare-face hero. Loops 3-4 tried
 * body-derived brow-band shells: the mesh is a tall sparse strip
 * (22-26mm per x-bin, diagonal), so band masks either visored
 * across the eyes (too tall/low) or covered only ~55% of verts
 * (too thin) \u2014 redesign trigger fired. The exact fix: tint the
 * rig's own named Eyebrows mesh (both bases, probed) \u2014 100%
 * coverage by construction, silhouette unchanged, opt-in per
 * hero via a `brows` face entry (legacy heroes without one keep
 * their render byte-identical). Generic utility: tint any named
 * rig mesh in a cloned base. */

export function tintNamedMesh(
  root: THREE.Object3D,
  meshName: string,
  hex: string,
): number {
  let tinted = 0;
  const color = new THREE.Color(hex);
  root.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || mesh.name !== meshName) return;
    const apply = (mat: THREE.Material) => {
      const m = mat as THREE.MeshToonMaterial;
      if (m && "color" in m) m.color.copy(color);
    };
    if (Array.isArray(mesh.material)) mesh.material.forEach(apply);
    else if (mesh.material) apply(mesh.material);
    tinted++;
  });
  return tinted;
}

/* ---- generated hair mass (restart round: the round-3 P2 hair gap) ----
 * The vendored asset hairstyles sit high (measured: simple-parted
 * front hairline y=0.160 rel Head in hs units vs brow top ~0.126 —
 * a tall bare forehead with temple skin triangles, no sideburns).
 * This system generates the hair as a body-derived scalp shell: the
 * head-dominant surface above an azimuth hairline curve, offset
 * along normals, skin-weighted like every other shell so it poses
 * for free — any hero (slicked, buzzed, swept) reuses it with
 * different hairline params. Heights are fractions of the MEASURED
 * head-top (rel Head/hs), not raw hs units: the female head-top
 * measures 0.255 hs-units vs male 0.212, so raw-hs hairlines would
 * sit at different forehead heights per base. Anchors probed on
 * both bases (restart round R1): brow top ~0.126m rel Head male
 * (≈0.59×top); the slicked front hairline targets ~0.80×top with a
 * centre dip (ghost-loop evidence: 0.66 read as a straight fringe
 * on this short-forehead toon base). */

export interface HairMassParams {
  /** hairline height at front centre (pre-dip), fraction of head-top
   * (def 0.80 — the toon base forehead is short: brow top ≈0.59×top,
   * and a slicked hairline sits ~0.16m rel Head on the male base) */
  front?: number;
  /** hairline at the temples (az 45°), fraction of head-top (def 0.77) */
  temple?: number;
  /** sideburn lock bottom (az ~70°, in front of the ear), fraction (def 0.38) */
  sideburn?: number;
  /** hairline over the ear (az 82–95°), fraction of head-top (def 0.40) */
  side?: number;
  /** nape hairline at the back (az 180°), fraction of head-top (def 0.20) */
  nape?: number;
  /** centre widow-peak dip depth, fraction of head-top (def 0.045) */
  dip?: number;
  /** base shell offset in metres (def 0.0075) */
  offset?: number;
  /** crown volume lift in metres, applied by hairCrownLift (def 0.004) */
  volume?: number;
  /** skin-weight-safe subdivision levels for a finer hairline (def 2) */
  subdivide?: number;
  /** Laplacian smoothing iterations in extraction (def 2) */
  smoothing?: number;
}

/** Measured head anatomy for the hairline: Head bone pos, headScale,
 * and the head-top height rel Head in hs units (dominant-Head verts). */
export function measureHeadTop(
  plan: MeasurementPlan,
): { head: THREE.Vector3; hs: number; topHs: number } {
  const head = plan.pos("Head") ?? new THREE.Vector3(0, 1.6, -0.017);
  const hs = plan.headScale || 1;
  let topHs = 0.212;
  const v = new THREE.Vector3();
  for (const src of plan.sources) {
    const si = src.geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
    const sw = src.geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
    const pos = src.geo.getAttribute("position") as THREE.BufferAttribute | null;
    if (!si || !sw || !pos) continue;
    for (let i = 0; i < pos.count; i++) {
      let dom = -1, domW = -1;
      for (let k = 0; k < si.itemSize; k++) {
        const w = sw.getComponent(i, k);
        if (w > domW) { domW = w; dom = si.getComponent(i, k); }
      }
      if (src.boneNames[dom] !== "Head") continue;
      v.fromBufferAttribute(pos, i);
      topHs = Math.max(topHs, (v.y - head.y) / hs);
    }
  }
  return { head, hs, topHs };
}

/** Hairline height (fraction of head-top) at an azimuth: 0 = front
 * (+Z), 90 = side, 180 = back. Smoothstep interpolation between the
 * probed control points (temple → sideburn lock → over-ear → nape). */
export function hairlineFrac(azAbsDeg: number, p: HairMassParams = {}): number {
  const front = p.front ?? 0.8;
  const temple = p.temple ?? 0.77;
  const sideburn = p.sideburn ?? 0.38;
  const side = p.side ?? 0.4;
  const nape = p.nape ?? 0.2;
  const pts: [number, number][] = [
    [0, front],
    [25, front + (temple - front) * 0.75],
    [45, temple],
    // late descent into the sideburn (az 62): a narrow lock in front
    // of the ear reads correctly; an early descent (az 58) renders
    // as a square blob over the ear (restart loop R3 ghost evidence)
    [62, temple + (sideburn - temple) * 0.75],
    [70, sideburn],
    [82, side],
    [95, side],
    [115, side + (nape - side) * 0.45],
    [140, side + (nape - side) * 0.75],
    [180, nape],
  ];
  const az = Math.min(180, Math.max(0, azAbsDeg));
  for (let i = 0; i < pts.length - 1; i++) {
    const [a0, v0] = pts[i]!;
    const [a1, v1] = pts[i + 1]!;
    if (az >= a0 && az <= a1) {
      const t = a1 > a0 ? (az - a0) / (a1 - a0) : 0;
      const s = t * t * (3 - 2 * t);
      return v0 + (v1 - v0) * s;
    }
  }
  return nape;
}

/** Scalp-region hair shell spec (see the section header for the
 * measured anchors). Pure + probeable: probeMask/probeSeating over
 * this spec kill bad hairlines numerically before any render. */
export function hairMassGarmentSpec(
  plan: MeasurementPlan,
  params: HairMassParams = {},
): GarmentSpec {
  const { head, hs, topHs } = measureHeadTop(plan);
  const dip = params.dip ?? 0.045;
  const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const rel = new THREE.Vector3();
  return {
    mask: (p, dom) => {
      if (dom !== "Head") return 0;
      rel.subVectors(p, head).multiplyScalar(1 / hs);
      const azAbs = Math.abs((Math.atan2(rel.x, rel.z) * 180) / Math.PI);
      let line = hairlineFrac(azAbs, params);
      // widow-peak dip at front centre (narrow gaussian in x)
      if (azAbs < 30) {
        line -= dip * Math.exp(-Math.pow(rel.x / 0.018, 2));
      }
      // hard brow guard: never let the front hairline approach the
      // brow band (top ~0.126m rel Head ≈ 0.59×top on the male base)
      if (azAbs < 45) line = Math.max(line, 0.6);
      const yFrac = rel.y / topHs;
      // cover ABOVE the hairline: ramp up as yFrac crosses `line`
      return sstep(line - 0.03, line + 0.03, yFrac);
    },
    offset: params.offset ?? 0.0075,
    smoothing: params.smoothing ?? 2,
    edgeThreshold: 0.5,
    // subdivide 1 by default + post-extraction boundary smoothing in
    // the component: subdivision alone plateaus (probed waviness
    // sub1 2.4mm / sub2 3.6mm / sub3 3.5mm — the mid-hairline curve,
    // not tri size, dominates), so the edge fix is smoothing the
    // kept index, not ever-finer cuts (restart loop R3)
    subdivide: params.subdivide ?? 1,
  };
}

/** Crown volume: push crown verts further along their normals so
 * the mass reads slicked-with-volume instead of a skin-tight cap.
 * `volume` metres at the very top, easing in from yFrac 0.74. */
export function hairCrownLift(
  geo: THREE.BufferGeometry,
  plan: MeasurementPlan,
  volume: number,
): void {
  if (volume <= 0) return;
  const { head, hs, topHs } = measureHeadTop(plan);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const nor = geo.getAttribute("normal") as THREE.BufferAttribute | null;
  if (!nor) return;
  const v = new THREE.Vector3();
  const arr = pos.array as Float32Array;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yFrac = ((v.y - head.y) / hs) / topHs;
    const t = Math.min(1, Math.max(0, (yFrac - 0.74) / 0.24));
    const s = t * t * (3 - 2 * t);
    if (s <= 0) continue;
    const lift = volume * s;
    arr[i * 3] += nor.getX(i) * lift;
    arr[i * 3 + 1] += nor.getY(i) * lift;
    arr[i * 3 + 2] += nor.getZ(i) * lift;
  }
  pos.needsUpdate = true;
}

/** Strand grooves as vertex colours (multiplies the hair colour):
 * fine azimuth stripes fanning from the crown + a darker centre
 * part line on the front-top. Subtle (0.9–1.0) — groove shading,
 * not a texture. Deterministic, no UV dependence. */
export function hairStrandColors(
  geo: THREE.BufferGeometry,
  plan: MeasurementPlan,
): void {
  const { head, hs } = measureHeadTop(plan);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).sub(head).multiplyScalar(1 / hs);
    const az = Math.atan2(v.x, v.z);
    let shade = 0.95 + 0.05 * Math.sin(az * 72);
    // centre part groove (front-top only)
    if (v.z > 0.03) {
      shade *= 1 - 0.2 * Math.exp(-Math.pow(v.x / 0.005, 2));
    }
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

/** Alternating azimuth panel shading (belt band segments etc.). */
export function azimuthPanelColors(
  geo: THREE.BufferGeometry,
  centre: THREE.Vector3,
  panels = 12,
): THREE.BufferGeometry {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ang = Math.atan2(v.z - centre.z, v.x - centre.x) + Math.PI;
    const sector = Math.floor((ang / (Math.PI * 2)) * panels);
    const shade = sector % 2 === 0 ? 1 : 0.88;
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}
