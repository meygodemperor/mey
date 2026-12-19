import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { surfaceNets } from "isosurface";
import { computeSkinWeights } from "@poqpoq/voxel-skinner";
import { smoothPositions } from "./garment";
import type { MeasurementPlan } from "./measure";

/**
 * Sculpt toolkit — SDF primitives + Newton projection, sculpted
 * construction volumes (lathe / tapered box), and skin-weight transfer.
 * Pure TS: no React, no DOM. Moved verbatim from `src/lib/generation.ts`
 * + `CharacterModel.tsx` in Phase B (core rescue).
 *
 * Construction primitives (subdivided sphere/box) exist only inside
 * these sculpt helpers — never as visible hero-facing geometry.
 */

const ALL_BONES = new Set<string>([
  "root", "pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head",
  "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r", "lowerarm_l",
  "lowerarm_r", "hand_l", "hand_r", "thigh_l", "thigh_r", "calf_l",
  "calf_r", "foot_l", "foot_r",
]);

/** Transfer skin weights from nearest body vertices (by bone NAME,
 * remapped to body-skeleton indices) onto generated geometry. */
export function transferSkinWeights(
  geo: THREE.BufferGeometry,
  plan: MeasurementPlan,
) {
  const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const n = posAttr.count;
  const skinIndex = new Uint16Array(n * 4);
  const skinWeight = new Float32Array(n * 4);
  const v = new THREE.Vector3();
  const bodyIdx = new Map<string, number>();
  // boneNames per source slot → body index, resolved per source below
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(posAttr, i);
    // nearest across ALL body verts (any bone): use a huge target set
    const hit = plan.nearestVert(ALL_BONES, v);
    if (!hit) continue;
    for (let k = 0; k < 4; k++) {
      const srcBoneName = hit.source.boneNames[hit.boneIndices[k] ?? -1] ?? "";
      let bi = bodyIdx.get(srcBoneName);
      if (bi === undefined) {
        bi = plan.bodyBoneIndex(srcBoneName);
        bodyIdx.set(srcBoneName, bi);
      }
      skinIndex[i * 4 + k] = Math.max(0, bi);
      skinWeight[i * 4 + k] = hit.weights[k] ?? 0;
    }
    // renormalise
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += skinWeight[i * 4 + k];
    if (sum > 0) for (let k = 0; k < 4; k++) skinWeight[i * 4 + k] /= sum;
  }
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
}

/* ---- SDF sculpting ---- */

export type SDF = (p: THREE.Vector3) => number;

export function sdEllipsoid(
  p: THREE.Vector3,
  c: THREE.Vector3,
  r: THREE.Vector3,
): number {
  const qx = (p.x - c.x) / r.x;
  const qy = (p.y - c.y) / r.y;
  const qz = (p.z - c.z) / r.z;
  const k0 = Math.hypot(qx, qy, qz);
  const k1 = Math.hypot(qx / r.x, qy / r.y, qz / r.z);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(r.x, r.y, r.z);
}

export function sdRoundBox(
  p: THREE.Vector3,
  c: THREE.Vector3,
  half: THREE.Vector3,
  corner: number,
): number {
  const qx = Math.abs(p.x - c.x) - (half.x - corner);
  const qy = Math.abs(p.y - c.y) - (half.y - corner);
  const qz = Math.abs(p.z - c.z) - (half.z - corner);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
  return (
    Math.hypot(ox, oy, oz) +
    Math.min(Math.max(qx, Math.max(qy, qz)), 0) -
    corner
  );
}

/** polynomial smooth-min union */
export function smin(a: number, b: number, k: number): number {
  const h = Math.min(1, Math.max(0, 0.5 + 0.5 * ((b - a) / k)));
  return b * (1 - h) + a * h - k * h * (1 - h);
}

/** smooth subtraction: a minus b (= smooth max(a, -b)).
 * Phase C fix: the Phase B form `smin(a,-b)` is union with the
 * complement of b (unbounded); correct smooth-subtraction is
 * `-smin(-a, b, k)`. (Unused before Phase C, so no render change.) */
export function ssub(a: number, b: number, k: number): number {
  return -smin(-a, b, k);
}

/** Newton-project every vertex onto the SDF iso-surface (d=0),
 * normals rebuilt from the SDF gradient. Base geometry is hidden
 * construction (subdivided sphere/box) — never visible as-is. */
export function sculptToSDF(
  geo: THREE.BufferGeometry,
  sdf: SDF,
  iters = 3,
) {
  const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  const g = new THREE.Vector3();
  const e = 0.0025;
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < posAttr.count; i++) {
      p.fromBufferAttribute(posAttr, i);
      const d = sdf(p);
      if (Math.abs(d) < 1e-6) continue;
      g.set(
        sdf(p.clone().add(new THREE.Vector3(e, 0, 0))) -
          sdf(p.clone().add(new THREE.Vector3(-e, 0, 0))),
        sdf(p.clone().add(new THREE.Vector3(0, e, 0))) -
          sdf(p.clone().add(new THREE.Vector3(0, -e, 0))),
        sdf(p.clone().add(new THREE.Vector3(0, 0, e))) -
          sdf(p.clone().add(new THREE.Vector3(0, 0, -e))),
      ).divideScalar(2 * e);
      const gl = g.lengthSq();
      if (gl < 1e-12) continue;
      p.addScaledVector(g, -d / gl);
      posAttr.setXYZ(i, p.x, p.y, p.z);
    }
  }
  posAttr.needsUpdate = true;
  const nor = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    p.fromBufferAttribute(posAttr, i);
    g.set(
      sdf(p.clone().add(new THREE.Vector3(e, 0, 0))) -
        sdf(p.clone().add(new THREE.Vector3(-e, 0, 0))),
      sdf(p.clone().add(new THREE.Vector3(0, e, 0))) -
        sdf(p.clone().add(new THREE.Vector3(0, -e, 0))),
      sdf(p.clone().add(new THREE.Vector3(0, 0, e))) -
        sdf(p.clone().add(new THREE.Vector3(0, 0, -e))),
    ).divideScalar(2 * e).normalize();
    nor[i * 3] = g.x;
    nor[i * 3 + 1] = g.y;
    nor[i * 3 + 2] = g.z;
  }
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return geo;
}

/* ---- sculpted construction volumes (R2) ----
 * sculptedBox/latheGeo: primitives exist only as construction that
 * gets vertex-sculpted (merged, tapered, smoothed) into conforming
 * parts — pouches, medallions, clasps. */

/** Sculpted box: merged-vertex box, bottom tapered, Laplacian-smoothed
 * into a soft volume (pouches, buckles). Construction primitive only. */
export function sculptedBoxGeo(w: number, h: number, d: number, taper = 0.28) {
  const geo = mergeVertices(new THREE.BoxGeometry(w, h, d, 3, 3, 3));
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const tBottom = Math.min(1, Math.max(0, -v.y / (h / 2)));
    const tTop = Math.min(1, Math.max(0, v.y / (h / 2)));
    const s = 1 - taper * tBottom - 0.1 * tTop;
    pos.setXYZ(i, v.x * s, v.y, v.z * s);
  }
  smoothPositions(geo, 3, 0.42);
  geo.computeVertexNormals();
  return geo;
}

/** Lathe profile (radius, height) → sculpted disc/medallion solid. */
export function latheGeo(profile: [number, number][], segs = 26) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segs);
  smoothPositions(geo, 1, 0.3);
  geo.computeVertexNormals();
  return geo;
}

/* ---- SDF meshing + hard details (Phase C.4) ----
 * Parts are meshed from signed-distance fields with surface nets
 * (isosurface), then Newton-refined + gradient-normalled by
 * sculptToSDF. Construction primitives live only inside these
 * helpers (grep-audit whitelist: this file). */

/** Mesh an SDF to a BufferGeometry via surface nets + sculptToSDF
 * refinement (gradient normals). Bounds are padded by the caller;
 * cell size trades fidelity for grid count (clamped 4..72/axis). */
export function sdfMeshGeometry(
  sdf: SDF,
  lo: THREE.Vector3,
  hi: THREE.Vector3,
  cell: number,
): THREE.BufferGeometry {
  const dims: [number, number, number] = [0, 1, 2].map((i) => {
    const span = [hi.x - lo.x, hi.y - lo.y, hi.z - lo.z][i];
    return Math.min(72, Math.max(4, Math.round(span / cell) + 1));
  }) as [number, number, number];
  const scratch = new THREE.Vector3();
  const mesh = surfaceNets(
    dims,
    (x, y, z) => {
      scratch.set(x, y, z);
      return sdf(scratch);
    },
    [
      [lo.x, lo.y, lo.z],
      [hi.x, hi.y, hi.z],
    ],
  );
  const positions = new Float32Array(mesh.positions.length * 3);
  mesh.positions.forEach((pt, i) => {
    positions[i * 3] = pt[0];
    positions[i * 3 + 1] = pt[1];
    positions[i * 3 + 2] = pt[2];
  });
  const indices: number[] = [];
  for (const cellVerts of mesh.cells) {
    // surface nets cells are quads (rarely tris/pentagons): fan-triangulate
    for (let k = 1; k + 1 < cellVerts.length; k++) {
      indices.push(cellVerts[0], cellVerts[k], cellVerts[k + 1]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  sculptToSDF(geo, sdf, 1);
  return geo;
}

/** Rounded disc SDF (axis +Y through centre c), optionally n-gon. */
export function sdDisc(
  p: THREE.Vector3,
  c: THREE.Vector3,
  r: number,
  h: number,
  corner: number,
  sides = 0,
): number {
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const dz = p.z - c.z;
  let rr = r;
  if (sides >= 3) {
    const sector = (Math.PI * 2) / sides;
    let a = Math.atan2(dz, dx);
    a = ((a % sector) + sector) % sector - sector / 2;
    rr = (r * Math.cos(sector / 2)) / Math.max(0.2, Math.cos(a));
  }
  const radial = Math.hypot(dx, dz);
  const qx = radial - rr + corner;
  const qy = Math.abs(dy) - h + corner;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    corner
  );
}

const ORIGIN = new THREE.Vector3(0, 0, 0);

/** Belt pouch body: tapered round-box volume (domain-warp taper). */
export function pouchGeometry(w = 0.085, h = 0.115, d = 0.052): THREE.BufferGeometry {
  const half = new THREE.Vector3(w / 2, h / 2, d / 2);
  const corner = Math.min(w, h, d) * 0.32;
  const q = new THREE.Vector3();
  const sdf: SDF = (p) => {
    const tB = Math.min(1, Math.max(0, -p.y / half.y));
    const tT = Math.min(1, Math.max(0, p.y / half.y));
    const s = 1 - 0.3 * tB - 0.1 * tT;
    q.set(p.x / s, p.y, p.z / s);
    return sdRoundBox(q, ORIGIN, half, corner);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-half.x * 1.3, -half.y * 1.3, -half.z * 1.35),
    new THREE.Vector3(half.x * 1.3, half.y * 1.3, half.z * 1.35),
    0.006,
  );
}

/** Pouch flap: thin round-box lid with a groove cut under its edge. */
export function pouchFlapGeometry(w = 0.09, h = 0.04, d = 0.057): THREE.BufferGeometry {
  const half = new THREE.Vector3(w / 2, h / 2, d / 2);
  const sdf: SDF = (p) => {
    const body = sdRoundBox(p, ORIGIN, half, 0.012);
    const groove = sdRoundBox(
      p,
      new THREE.Vector3(0, -h * 0.34, 0),
      new THREE.Vector3(w * 0.52, h * 0.2, d * 0.52),
      0.005,
    );
    return ssub(body, groove, 0.004);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-half.x * 1.3, -half.y * 1.6, -half.z * 1.35),
    new THREE.Vector3(half.x * 1.3, half.y * 1.6, half.z * 1.35),
    0.005,
  );
}

/** Sigil-belt medallion: domed disc (base at local y=0, dome +Y),
 * optionally hex-prism (sides=6). Matches the R2 lathe medallion
 * envelope (r 0.064, height 0.029) as an SDF solid. */
export function medallionGeometry(
  rad = 0.064,
  height = 0.029,
  sides = 0,
): THREE.BufferGeometry {
  const h = height / 2;
  const sdf: SDF = (p) => {
    const disc = sdDisc(p, new THREE.Vector3(0, h * 0.8, 0), rad, h * 0.8, 0.006, sides);
    const dome = sdEllipsoid(
      p,
      new THREE.Vector3(0, h * 0.9, 0),
      new THREE.Vector3(rad * 0.8, height * 0.62, rad * 0.8),
    );
    return Math.max(smin(disc, dome, 0.008), -p.y - 0.001);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-rad * 1.25, -0.005, -rad * 1.25),
    new THREE.Vector3(rad * 1.25, height * 1.25, rad * 1.25),
    0.004,
  );
}

/** Rectangular buckle: soft round-box with a raised front boss. */
export function buckleRectGeometry(w: number, h: number, d: number): THREE.BufferGeometry {
  const half = new THREE.Vector3(w / 2, h / 2, d / 2);
  const sdf: SDF = (p) => {
    const body = sdRoundBox(p, ORIGIN, half, d * 0.3);
    const boss = sdEllipsoid(
      p,
      new THREE.Vector3(0, 0, d * 0.32),
      new THREE.Vector3(w * 0.3, h * 0.32, d * 0.3),
    );
    return smin(body, boss, 0.006);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-half.x * 1.3, -half.y * 1.3, -half.z * 1.5),
    new THREE.Vector3(half.x * 1.3, half.y * 1.3, half.z * 1.5),
    0.005,
  );
}

/** Cape clasp pad: squashed ellipsoid stack (base flattened at y=0),
 * matching the R2 lathe profile envelope (r 0.042, height 0.024). */
export function claspPadGeometry(): THREE.BufferGeometry {
  const sdf: SDF = (p) => {
    const a = sdEllipsoid(p, new THREE.Vector3(0, 0.01, 0), new THREE.Vector3(0.042, 0.012, 0.042));
    const b = sdEllipsoid(p, new THREE.Vector3(0, 0.016, 0), new THREE.Vector3(0.032, 0.01, 0.032));
    return Math.max(smin(a, b, 0.01), -p.y - 0.001);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-0.055, -0.005, -0.055),
    new THREE.Vector3(0.055, 0.032, 0.055),
    0.0035,
  );
}

/** Cape clasp centre dome (r 0.023, height 0.016 envelope). */
export function claspCentreGeometry(): THREE.BufferGeometry {
  const sdf: SDF = (p) => {
    const dome = sdEllipsoid(p, new THREE.Vector3(0, 0.007, 0), new THREE.Vector3(0.023, 0.010, 0.023));
    const base = sdDisc(p, new THREE.Vector3(0, 0.002, 0), 0.023, 0.004, 0.003);
    return Math.max(smin(base, dome, 0.006), -p.y - 0.001);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-0.032, -0.005, -0.032),
    new THREE.Vector3(0.032, 0.022, 0.032),
    0.003,
  );
}

/** Sword crossguard: tapered round-box bar + centre collar (SDF). */
export function guardGeometry(): THREE.BufferGeometry {
  const half = new THREE.Vector3(0.085, 0.011, 0.017);
  const q = new THREE.Vector3();
  const sdf: SDF = (p) => {
    const taper = 1 + 0.7 * Math.min(1, Math.abs(p.x) / half.x);
    q.set(p.x, p.y * taper, p.z * (1 + 0.3 * Math.min(1, Math.abs(p.x) / half.x)));
    const bar = sdRoundBox(q, ORIGIN, half, 0.009);
    const collar = sdEllipsoid(p, ORIGIN, new THREE.Vector3(0.032, 0.021, 0.025));
    return smin(bar, collar, 0.006);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-0.105, -0.032, -0.036),
    new THREE.Vector3(0.105, 0.032, 0.036),
    0.004,
  );
}

/** Pointed fin blade SDF: a tapered, slightly swept plate extending
 * +X (len), chord along Y, thickness Z. Domain-warp taper pinches the
 * chord to a point at the tip and the plate sweeps back (−Y) like a
 * cowl ear / gauntlet fin. Reusable fin system (ears, gauntlet fins,
 * mohawk fins…), meshed via surface nets — never a naked prism. */
export function finBladeGeometry(
  len = 0.06,
  chord = 0.052,
  thick = 0.009,
  sweep = 0.35,
): THREE.BufferGeometry {
  const half = new THREE.Vector3(len / 2, chord / 2, thick / 2);
  const corner = Math.min(thick, chord) * 0.45;
  const c = new THREE.Vector3(len / 2, 0, 0);
  const q = new THREE.Vector3();
  const sdf: SDF = (p) => {
    const t = Math.min(1, Math.max(0, p.x / len));
    const pinch = 1 - 0.82 * Math.pow(t, 1.6);
    const thickPinch = 1 - 0.55 * t;
    q.set(p.x, (p.y + sweep * len * t * t) / Math.max(0.12, pinch), p.z / Math.max(0.3, thickPinch));
    return sdRoundBox(q, c, half, corner);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-len * 0.25, -chord * 0.9, -thick * 1.6),
    new THREE.Vector3(len * 1.2, chord * 0.9, thick * 1.6),
    0.0035,
  );
}

/** Cowl-ear fin: same fin system oriented +Y (height), chord along Z
 * (front–back), thickness X (side–side). Tip sweeps back (−Z). */
export function earFinGeometry(
  height = 0.125,
  chord = 0.052,
  thick = 0.02,
): THREE.BufferGeometry {
  const half = new THREE.Vector3(thick / 2, height / 2, chord / 2);
  const corner = Math.min(thick, chord) * 0.45;
  const c = new THREE.Vector3(0, height / 2, 0);
  const q = new THREE.Vector3();
  const sdf: SDF = (p) => {
    const t = Math.min(1, Math.max(0, p.y / height));
    const pinch = 1 - 0.85 * Math.pow(t, 1.7);
    const thickPinch = 1 - 0.6 * t;
    q.set(
      p.x / Math.max(0.3, thickPinch),
      p.y,
      (p.z + 0.22 * height * t * t) / Math.max(0.12, pinch),
    );
    return sdRoundBox(q, c, half, corner);
  };
  return sdfMeshGeometry(
    sdf,
    new THREE.Vector3(-thick * 1.4, -height * 0.18, -chord * 1.1),
    new THREE.Vector3(thick * 1.4, height * 1.12, chord * 1.1),
    0.0035,
  );
}

/* ---- decal helpers (construction only; whitelisted here) ----
 * Flat decals (sigils, device screens, eye discs) are legitimately
 * planar; the geometry is built here so components carry no
 * primitive ctors (Phase C grep-audit). */

export function decalPlaneGeo(w: number, h: number): THREE.BufferGeometry {
  return new THREE.PlaneGeometry(w, h);
}

export function discGeo(r: number, segs = 14): THREE.BufferGeometry {
  return new THREE.CircleGeometry(r, segs);
}

/* ---- voxel geodesic skinning (Phase C, @poqpoq/voxel-skinner) ----
 * Dionne & de Lasa SCA 2013: geodesic distances through the voxelised
 * volume from each bone segment seed per-vertex weights. Used for
 * SDF-meshed parts authored in bind space (belt pouches): bones are
 * head/tail segment pairs from the MeasurementPlan, output indices
 * remapped to body-skeleton indices. */

export type BoneSegmentPair = [boneName: string, headBone: string, tailBone: string];

export function voxelSkinGeometry(
  geo: THREE.BufferGeometry,
  plan: MeasurementPlan,
  bonePairs: BoneSegmentPair[],
  resolution = 32,
): THREE.BufferGeometry {
  const index = geo.getIndex();
  if (!index) return geo;
  const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const positions = new Float32Array(posAttr.array as ArrayLike<number>);
  const indices = new Uint32Array(index.array as ArrayLike<number>);
  // The voxeliser volume is the part mesh itself; bone heads live
  // outside it, so geodesic seeds must snap to the part surface
  // (nearest vertex) or the solver returns all-zero weights.
  const v = new THREE.Vector3();
  const snapToPart = (pt: THREE.Vector3): [number, number, number] => {
    let best = Infinity;
    const out = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i);
      const d = v.distanceToSquared(pt);
      if (d < best) { best = d; out.copy(v); }
    }
    return [out.x, out.y, out.z];
  };
  const fallback = new THREE.Vector3();
  const bones = bonePairs.map(([, headBone, tailBone]) => {
    const head = plan.pos(headBone) ?? fallback;
    const tail = plan.pos(tailBone) ?? head;
    return { head: snapToPart(head), tail: snapToPart(tail) };
  });
  const res = computeSkinWeights(positions, indices, bones, {
    resolution,
    maxInfluences: 4,
    smoothing: 0.15,
  });
  // Renormalise defensively; if the solver produced nothing usable
  // (all-zero weights), fall back to nearest-vertex transfer.
  const skinIndex = new Uint16Array(res.skinIndices.length);
  const skinWeight = new Float32Array(res.skinWeights.length);
  const remap = bonePairs.map(([name]) => Math.max(0, plan.bodyBoneIndex(name)));
  let usable = 0;
  for (let i = 0; i < res.skinIndices.length; i += 4) {
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += res.skinWeights[i + k];
    if (sum > 1e-9) usable++;
    for (let k = 0; k < 4; k++) {
      skinIndex[i + k] = remap[res.skinIndices[i + k]] ?? 0;
      skinWeight[i + k] = sum > 1e-9 ? res.skinWeights[i + k] / sum : 0;
    }
    if (sum <= 1e-9) skinWeight[i] = 1;
  }
  if (usable === 0) {
    transferSkinWeights(geo, plan);
    return geo;
  }
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  return geo;
}
