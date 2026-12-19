import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import {
  closestPointOnSurface,
  type ShellSourceLike,
} from "./measure";

/**
 * Numeric mesh-quality probes — pure TS, Node-testable (round-2
 * system review). These exist so a design experiment can be killed
 * in milliseconds in vitest instead of costing a full render cycle.
 *
 * Round-2 loop evidence: belt-ramp tweaks (loops 6–9), belt
 * smoothing 5→2 (loop 9), and the DoubleSide backface hypothesis
 * (loop 7) were each settled only by rendering. Every one of those
 * questions is a number on the bind-space geometry:
 *  - "did the ramp fix the spikes?"  -> probeGeometry().spikes
 *  - "did smoothing help?"           -> spikes / maxEdgeLength delta
 *  - "is it backface culling?"       -> probeGeometry().flipped
 *  - "does the mask actually cover?" -> probeMask().keptTris/…traddles
 *
 * Metrics follow the standard triangular-element quality measures
 * (Verdict / CUBIT): edge ratio Lmax/Lmin (1 = equilateral),
 * minimum included angle, longest edge. A "spike" triangle is a
 * needle: high edge ratio on a long edge — exactly the hip-crease
 * triangles that spike beside the belt buckle.
 */

export interface TriQuality {
  /** triangle ordinal (index/3 for indexed geometry) */
  index: number;
  edgeRatio: number;
  /** Verdict aspect ratio Lmax·perimeter/(4√3·A) — 1 = equilateral;
   * catches flat slivers (one angle →180°) that edge ratio misses */
  aspectRatio: number;
  minAngleDeg: number;
  longestEdge: number;
  area: number;
  centroid: [number, number, number];
}

export interface GeometryProbe {
  triangles: number;
  vertices: number;
  /** area ~ 0 triangles */
  degenerate: number;
  /** needles/slivers: aspectRatio > spikeEdgeRatio AND
   * longestEdge > spikeMinEdge (field name kept from v1; the
   * threshold now applies to aspect ratio — see TriQuality) */
  spikes: number;
  spikeEdgeRatio: number;
  maxEdgeLength: number;
  meanEdgeLength: number;
  /** maxEdgeLength / meanEdgeLength — relative spike measure
   * (a big smooth shell legitimately has long edges; a band whose
   * longest edge dwarfs its mean is spiking) */
  maxEdgeOverMean: number;
  maxEdgeRatio: number;
  /** smallest minimum-angle over all triangles (deg) */
  minAngleDeg: number;
  /** triangles whose face normal opposes their vertex normals */
  flipped: number;
  hasSkin: boolean;
  /** verts with zero total skin weight (collapse to origin when posed) */
  zeroWeightVerts: number;
  /** verts whose skin weights do not sum to ~1 */
  badWeightSums: number;
  /** top-5 worst triangles by aspect ratio */
  worst: TriQuality[];
  bounds: { min: [number, number, number]; max: [number, number, number] };
}

export interface ProbeOptions {
  /** needle threshold on Lmax/Lmin (default 6) */
  spikeEdgeRatio?: number;
  /** a needle must also be at least this long (m, default 0.02) */
  spikeMinEdge?: number;
}

export function probeGeometry(
  geo: THREE.BufferGeometry,
  opts: ProbeOptions = {},
): GeometryProbe {
  const spikeEdgeRatio = opts.spikeEdgeRatio ?? 6;
  const spikeMinEdge = opts.spikeMinEdge ?? 0.02;
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const nor = geo.getAttribute("normal") as THREE.BufferAttribute | null;
  const index = geo.getIndex();
  const triCount = index ? index.count / 3 : Math.floor(pos.count / 3);

  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), bc = new THREE.Vector3();
  const na = new THREE.Vector3(), nb = new THREE.Vector3(), nc = new THREE.Vector3();
  const faceN = new THREE.Vector3();

  let degenerate = 0, spikes = 0, flipped = 0;
  let maxEdge = 0, sumEdge = 0, edgeSamples = 0;
  let maxRatio = 0, minAngle = 180;
  const worst: TriQuality[] = [];

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    ab.subVectors(b, a); ac.subVectors(c, a); bc.subVectors(c, b);
    const l0 = ab.length(), l1 = ac.length(), l2 = bc.length();
    const longest = Math.max(l0, l1, l2);
    const shortest = Math.max(1e-12, Math.min(l0, l1, l2));
    const edgeRatio = longest / shortest;
    faceN.crossVectors(ab, ac);
    const area = faceN.length() * 0.5;
    if (area < 1e-9) degenerate++;
    // Verdict aspect ratio: 1 for equilateral, →∞ for needles AND
    // flat slivers. Edge ratio alone misses slivers (measured:
    // a 100×4mm sliver has edge ratio 2 but aspect ratio ~14).
    const aspectRatio =
      area > 1e-12 ? (longest * (l0 + l1 + l2)) / (4 * Math.sqrt(3) * area) : Infinity;
    if (aspectRatio > spikeEdgeRatio && longest > spikeMinEdge) spikes++;
    maxRatio = Math.max(maxRatio, edgeRatio);
    maxEdge = Math.max(maxEdge, longest);
    sumEdge += l0 + l1 + l2; edgeSamples += 3;
    // minimum included angle via law of cosines on the longest edge's
    // opposite vertex is wrong-vertex prone; use the three angles'
    // minimum through normalized edge dots (cheap, exact enough).
    const ang = (u: THREE.Vector3, v: THREE.Vector3) =>
      (Math.acos(Math.min(1, Math.max(-1, u.dot(v) / (u.length() * v.length() || 1e-12)))) * 180) / Math.PI;
    const minAng = Math.min(
      ang(ab, ac),
      ang(ab.clone().negate(), bc),
      ang(ac.clone().negate(), bc.clone().negate()),
    );
    minAngle = Math.min(minAngle, minAng);
    if (nor && area > 1e-12) {
      na.fromBufferAttribute(nor, i0);
      nb.fromBufferAttribute(nor, i1);
      nc.fromBufferAttribute(nor, i2);
      const dot = faceN.normalize().dot(na.clone().add(nb).add(nc));
      if (dot < 0) flipped++;
    }
    if (worst.length < 5 || aspectRatio > worst[worst.length - 1].aspectRatio) {
      worst.push({
        index: t,
        edgeRatio,
        aspectRatio,
        minAngleDeg: minAng,
        longestEdge: longest,
        area,
        centroid: [
          (a.x + b.x + c.x) / 3,
          (a.y + b.y + c.y) / 3,
          (a.z + b.z + c.z) / 3,
        ],
      });
      worst.sort((x, y) => y.aspectRatio - x.aspectRatio);
      worst.length = Math.min(worst.length, 5);
    }
  }

  const si = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
  const sw = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
  const hasSkin = Boolean(si && sw);
  let zeroWeightVerts = 0, badWeightSums = 0;
  if (hasSkin) {
    for (let i = 0; i < sw!.count; i++) {
      let s = 0;
      for (let k = 0; k < sw!.itemSize; k++) s += sw!.getComponent(i, k);
      if (s < 1e-6) zeroWeightVerts++;
      else if (Math.abs(s - 1) > 0.01) badWeightSums++;
    }
  }

  return {
    triangles: triCount,
    vertices: pos.count,
    degenerate,
    spikes,
    spikeEdgeRatio,
    maxEdgeLength: maxEdge,
    meanEdgeLength: edgeSamples ? sumEdge / edgeSamples : 0,
    maxEdgeOverMean:
      edgeSamples && sumEdge > 0 ? maxEdge / (sumEdge / edgeSamples) : 0,
    maxEdgeRatio: maxRatio,
    minAngleDeg: triCount ? minAngle : 0,
    flipped,
    hasSkin,
    zeroWeightVerts,
    badWeightSums,
    worst,
    bounds: {
      min: [bb.min.x, bb.min.y, bb.min.z],
      max: [bb.max.x, bb.max.y, bb.max.z],
    },
  };
}

/** One-line human summary for loop ledgers / test output. */
export function summarizeProbe(label: string, p: GeometryProbe): string {
  return (
    `${label}: tris=${p.triangles} spikes=${p.spikes} degenerate=${p.degenerate} ` +
    `flipped=${p.flipped} maxEdge=${p.maxEdgeLength.toFixed(4)}m meanEdge=${p.meanEdgeLength.toFixed(4)}m max/mean=${p.maxEdgeOverMean.toFixed(1)} ` +
    `maxEdgeRatio=${p.maxEdgeRatio.toFixed(1)} minAngle=${p.minAngleDeg.toFixed(1)}deg` +
    (p.hasSkin ? ` zeroW=${p.zeroWeightVerts} badSums=${p.badWeightSums}` : "")
  );
}

/* ---- cover-mask probe (bind-space completeness without a render) ---- */

export interface MaskProbe {
  /** triangles in the sources */
  sourceTris: number;
  /** triangles fully above threshold (what extraction keeps) */
  keptTris: number;
  /** triangles straddling the threshold (the cut edge — stair-step zone) */
  straddleTris: number;
  /** longest edge among straddle triangles (m) — the stair-step size;
   * halves with each subdivision level on the same cut curve */
  straddleMaxEdge: number;
  /** verts with cover > threshold */
  coveredVerts: number;
  totalVerts: number;
}

/**
 * Evaluate a cover mask over the shell sources WITHOUT extracting:
 * how much survives, and how much of the cut runs through
 * straddling triangles (each one is a visible stair-step). This is
 * the check loop 6 ran ad-hoc for the glove slit ("bind-space
 * masks complete") — now a reusable assertion input.
 */
export function probeMask(
  sources: ShellSourceLike[],
  mask: (pos: THREE.Vector3, domBone: string) => number,
  edgeThreshold = 0.5,
): MaskProbe {
  const v = new THREE.Vector3();
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  let sourceTris = 0, keptTris = 0, straddleTris = 0, straddleMaxEdge = 0;
  let coveredVerts = 0, totalVerts = 0;
  for (const src of sources) {
    const geo = src.geo;
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    const si = geo.getAttribute("skinIndex") as THREE.BufferAttribute | null;
    const sw = geo.getAttribute("skinWeight") as THREE.BufferAttribute | null;
    if (!si || !sw) continue;
    const cover = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      let dom = -1, domW = -1;
      for (let k = 0; k < si.itemSize; k++) {
        const w = sw.getComponent(i, k);
        if (w > domW) { domW = w; dom = si.getComponent(i, k); }
      }
      v.fromBufferAttribute(pos, i);
      cover[i] = mask(v, src.boneNames[dom] ?? "");
      totalVerts++;
      if (cover[i] > edgeThreshold) coveredVerts++;
    }
    const index = geo.getIndex();
    const tris = index ? index.count / 3 : Math.floor(pos.count / 3);
    sourceTris += tris;
    for (let t = 0; t < tris; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      const mn = Math.min(cover[i0], cover[i1], cover[i2]);
      const mx = Math.max(cover[i0], cover[i1], cover[i2]);
      if (mn > edgeThreshold) keptTris++;
      else if (mx > edgeThreshold) {
        straddleTris++;
        va.fromBufferAttribute(pos, i0);
        vb.fromBufferAttribute(pos, i1);
        vc.fromBufferAttribute(pos, i2);
        straddleMaxEdge = Math.max(
          straddleMaxEdge,
          va.distanceTo(vb), vb.distanceTo(vc), vc.distanceTo(va),
        );
      }
    }
  }
  return { sourceTris, keptTris, straddleTris, straddleMaxEdge, coveredVerts, totalVerts };
}

/* ---- decal seating probe (nextgen-2 T1.2; Research A §B.3) ----
 * The crookedness number: how far a seated decal patch deviates from
 * its intended frame in roll, normal, lift and scale. Pure TS,
 * Node-testable; measures bind-space geometry without a render.
 * Gates below were set from the fixed implementation's residuals
 * (legacy rx=-8 planes measure roll/edge-lift failures first). */

export interface DecalFrameLike {
  origin: THREE.Vector3;
  xAxis: THREE.Vector3;
  yAxis: THREE.Vector3;
  zAxis: THREE.Vector3;
  width: number;
  height: number;
  /** surface bones the patch is seated on (edge-lift queries) */
  bones?: Set<string>;
}

export interface DecalProbe {
  triangles: number;
  vertices: number;
  /** deg between area-weighted patch mean normal and frame Z */
  normalAngleDeg: number;
  /** signed deg in the tangent plane: patch "up" (UV-v gradient) vs frame Y — THE crookedness number */
  rollDeg: number;
  /** (patchCentroid - origin) dot frameZ, mm */
  posResidualMm: number;
  /** per-vertex signed distance to target surface, mm percentiles */
  edgeLiftP10Mm: number;
  edgeLiftP50Mm: number;
  edgeLiftP90Mm: number;
  /** p90-p10 of edge lift (flat plane on a curve fails this at corners) */
  edgeLiftRangeMm: number;
  /** fractional extent residual along frame X/Y vs spec (max abs) */
  scaleResidual: number;
  scaleResidualX: number;
  scaleResidualY: number;
  /** tris whose face normal deviates from frame Z by > maxAngleDeg */
  backfaceTris: number;
  centroid: [number, number, number];
}

/**
 * Gates tuned AFTER measuring both states on batman / god-emperor /
 * superman params (nextgen-2 T1.2 acceptance evidence):
 *  - legacy rx=-8 planes: normalAng up to 8.65deg (god-emperor),
 *    edge-lift range 53-71mm, scale residual 0.14-0.23 (corners in air
 *    project outside the footprint) — FAIL on lift+scale (+normal on GE).
 *  - fixed box-projected patches: roll ≤1.9deg, lift range ≤0.9mm,
 *    normalAng ≤4.4deg (mean over a conforming curved patch is not the
 *    centre normal — 5deg accommodates curvature, still catches 8.65),
 *    scale ≤0.092 (superman X footprint loses ~9% to the maxAngle
 *    shoulder cull by design; 0.10 gate, legacy plane is 0.23).
 */
export const DECAL_GATES = {
  normalAngleDeg: 5,
  rollDeg: 2,
  edgeLiftRangeMm: 3,
  scaleResidual: 0.1,
  backfaceTris: 0,
} as const;

function percentile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.floor(q * sorted.length)));
  return sorted[i]!;
}

export function probeDecal(
  geo: THREE.BufferGeometry,
  sources: ShellSourceLike[],
  frame: DecalFrameLike,
  opts: { maxAngleDeg?: number } = {},
): DecalProbe {
  const maxAngleDeg = opts.maxAngleDeg ?? 65;
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute | null;
  const index = geo.getIndex();
  const triCount = index ? index.count / 3 : Math.floor(pos.count / 3);
  geo.computeBoundingBox();

  const centroid = new THREE.Vector3();
  const verts: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    verts.push(v);
    centroid.add(v);
  }
  if (pos.count) centroid.multiplyScalar(1 / pos.count);

  // area-weighted mean face normal + backface count
  const meanN = new THREE.Vector3();
  let backfaceTris = 0;
  const cosMax = Math.cos((maxAngleDeg * Math.PI) / 180);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), fn = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.copy(verts[i0]!); b.copy(verts[i1]!); c.copy(verts[i2]!);
    ab.subVectors(b, a); ac.subVectors(c, a);
    fn.crossVectors(ab, ac);
    const area2 = fn.length();
    if (area2 < 1e-12) continue;
    fn.divideScalar(area2);
    meanN.addScaledVector(fn, area2 * 0.5);
    if (fn.dot(frame.zAxis) < cosMax) backfaceTris++;
  }
  const normalAngleDeg =
    meanN.lengthSq() > 1e-12
      ? (Math.acos(Math.min(1, Math.max(-1, meanN.normalize().dot(frame.zAxis)))) * 180) / Math.PI
      : 180;

  // patch "up": least-squares gradient direction of increasing UV v
  // (position ~= centroid + a*(u-.5) + b*(v-.5); b is the up vector).
  // LSQ beats the covariance shortcut on curved patches, where the
  // surface bends v-lines sideways. Falls back to the centroid ->
  // top-decile direction when no UVs exist.
  const upVec = new THREE.Vector3();
  if (uv && uv.count === pos.count) {
    // central-region fit: emblem orientation as worn is read at the
    // patch centre; edge verts bend with curvature and skew the fit.
    const central: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      if (u >= 0.25 && u <= 0.75 && v >= 0.25 && v <= 0.75) central.push(i);
    }
    const fitIdx = central.length >= 12 ? central : verts.map((_, i) => i);
    // area weights (coarse tessellation samples irregularly; unweighted
    // fits chase whichever triangle corner happens to be sampled)
    const vArea = new Float64Array(pos.count);
    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      const ar = verts[i0]!.clone().sub(verts[i1]!).cross(verts[i0]!.clone().sub(verts[i2]!)).length() * 0.5;
      vArea[i0]! += ar / 3; vArea[i1]! += ar / 3; vArea[i2]! += ar / 3;
    }
    const fc = new THREE.Vector3();
    let wSum = 0;
    for (const i of fitIdx) { fc.addScaledVector(verts[i]!, vArea[i]!); wSum += vArea[i]!; }
    if (wSum > 0) fc.multiplyScalar(1 / wSum);
    let suu = 0, svv = 0, suv = 0;
    const gu = new THREE.Vector3(), gv = new THREE.Vector3();
    for (const i of fitIdx) {
      const w = vArea[i]!;
      const du = uv.getX(i) - 0.5, dv = uv.getY(i) - 0.5;
      const rel = verts[i]!.clone().sub(fc);
      suu += w * du * du; svv += w * dv * dv; suv += w * du * dv;
      gu.addScaledVector(rel, w * du);
      gv.addScaledVector(rel, w * dv);
    }
    const det = suu * svv - suv * suv;
    if (Math.abs(det) > 1e-12) {
      // b = (suu*gv - suv*gu) / det
      upVec.copy(gv.multiplyScalar(suu)).addScaledVector(gu, -suv).divideScalar(det);
    } else {
      upVec.copy(gv);
    }
  } else {
    const sorted = [...verts].sort(
      (p, q) => p.clone().sub(centroid).dot(frame.yAxis) - q.clone().sub(centroid).dot(frame.yAxis),
    );
    const top = sorted.slice(Math.max(0, Math.floor(sorted.length * 0.9)));
    for (const v of top) upVec.add(v.clone().sub(centroid));
  }
  let rollDeg = 0;
  if (upVec.lengthSq() > 1e-14) {
    const tangentUp = upVec.addScaledVector(frame.zAxis, -upVec.dot(frame.zAxis));
    if (tangentUp.lengthSq() > 1e-14) {
      tangentUp.normalize();
      const cross = new THREE.Vector3().crossVectors(frame.yAxis, tangentUp);
      rollDeg =
        (Math.atan2(cross.dot(frame.zAxis), frame.yAxis.dot(tangentUp)) * 180) / Math.PI;
    }
  }

  const posResidualMm = centroid.clone().sub(frame.origin).dot(frame.zAxis) * 1000;

  // edge lift: signed distance of every patch vertex to the target surface.
  // The surface-projected points also give the true painted footprint:
  // a lifted patch's raw extent grows by lift*sin(edge normal fan), so
  // scale is measured on the projection, not the offset shell.
  const bones =
    frame.bones ??
    new Set(sources.flatMap((s) => s.boneNames));
  const lifts: number[] = [];
  const surfPoints: THREE.Vector3[] = [];
  for (const v of verts) {
    const hit = closestPointOnSurface(sources, bones, v);
    if (!hit) continue;
    lifts.push(v.clone().sub(hit.point).dot(hit.normal) * 1000);
    surfPoints.push(hit.point);
  }
  lifts.sort((x, y) => x - y);

  // extent along frame axes vs spec (surface-projected footprint)
  const extentPts = surfPoints.length >= Math.max(4, verts.length * 0.5) ? surfPoints : verts;
  const extCentroid = new THREE.Vector3();
  for (const v of extentPts) extCentroid.add(v);
  if (extentPts.length) extCentroid.multiplyScalar(1 / extentPts.length);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const rel = new THREE.Vector3();
  for (const v of extentPts) {
    rel.subVectors(v, extCentroid);
    const px = rel.dot(frame.xAxis), py = rel.dot(frame.yAxis);
    minX = Math.min(minX, px); maxX = Math.max(maxX, px);
    minY = Math.min(minY, py); maxY = Math.max(maxY, py);
  }
  const scaleResidualX = frame.width > 0 ? (maxX - minX) / frame.width - 1 : 0;
  const scaleResidualY = frame.height > 0 ? (maxY - minY) / frame.height - 1 : 0;
  const p10 = percentile(lifts, 0.1);
  const p50 = percentile(lifts, 0.5);
  const p90 = percentile(lifts, 0.9);

  return {
    triangles: triCount,
    vertices: pos.count,
    normalAngleDeg,
    rollDeg,
    posResidualMm,
    edgeLiftP10Mm: p10,
    edgeLiftP50Mm: p50,
    edgeLiftP90Mm: p90,
    edgeLiftRangeMm: lifts.length ? p90 - p10 : 0,
    scaleResidual: Math.max(Math.abs(scaleResidualX), Math.abs(scaleResidualY)),
    scaleResidualX,
    scaleResidualY,
    backfaceTris,
    centroid: [centroid.x, centroid.y, centroid.z],
  };
}

export function decalProbePass(p: DecalProbe): boolean {
  return (
    Math.abs(p.normalAngleDeg) <= DECAL_GATES.normalAngleDeg &&
    Math.abs(p.rollDeg) <= DECAL_GATES.rollDeg &&
    p.edgeLiftRangeMm <= DECAL_GATES.edgeLiftRangeMm &&
    p.scaleResidual <= DECAL_GATES.scaleResidual &&
    p.backfaceTris <= DECAL_GATES.backfaceTris
  );
}

export function summarizeDecalProbe(label: string, p: DecalProbe): string {
  return (
    `${label}: tris=${p.triangles} roll=${p.rollDeg.toFixed(2)}deg ` +
    `normalAng=${p.normalAngleDeg.toFixed(2)}deg posRes=${p.posResidualMm.toFixed(1)}mm ` +
    `lift[p10=${p.edgeLiftP10Mm.toFixed(1)} p50=${p.edgeLiftP50Mm.toFixed(1)} p90=${p.edgeLiftP90Mm.toFixed(1)} range=${p.edgeLiftRangeMm.toFixed(1)}]mm ` +
    `scaleRes=${p.scaleResidual.toFixed(3)} backface=${p.backfaceTris} pass=${decalProbePass(p)}`
  );
}

/* ---- ghost-mannequin seating probe (nextgen-2 T2.2) ----
 * Numeric fit gates for a part judged BEFORE assembly: signed
 * distance range to the body surface + penetration share. */

export interface SeatingProbe {
  vertices: number;
  minDistMm: number;
  maxDistMm: number;
  meanDistMm: number;
  /** verts strictly below the surface (signed dist < 0) */
  penetratingVerts: number;
  penetratingPct: number;
  /** verts inside the frame footprint box (0..1), when a frame is given */
  coveragePct: number | null;
  hasSkin: boolean;
  badWeightSums: number;
}

export function probeSeating(
  geo: THREE.BufferGeometry,
  sources: ShellSourceLike[],
  bones: Set<string>,
  frame?: DecalFrameLike,
): SeatingProbe {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const dists: number[] = [];
  let penetrating = 0;
  let covered = 0;
  const v = new THREE.Vector3();
  const rel = new THREE.Vector3();
  // Shell extractions keep the full source vertex buffer with a
  // filtered index — unreferenced verts are not part of the part
  // and would poison the seating numbers (huge false distances).
  const srcIndex = geo.getIndex();
  const vertIds: number[] = [];
  if (srcIndex) {
    const used = new Set<number>();
    for (let i = 0; i < srcIndex.count; i++) used.add(srcIndex.getX(i));
    vertIds.push(...used);
  } else {
    for (let i = 0; i < pos.count; i++) vertIds.push(i);
  }
  for (const i of vertIds) {
    v.fromBufferAttribute(pos, i);
    const hit = closestPointOnSurface(sources, bones, v);
    if (!hit) continue;
    const d = v.clone().sub(hit.point).dot(hit.normal) * 1000;
    dists.push(d);
    if (d < 0) penetrating++;
    if (frame) {
      rel.subVectors(v, frame.origin);
      const px = Math.abs(rel.dot(frame.xAxis)) <= frame.width / 2;
      const py = Math.abs(rel.dot(frame.yAxis)) <= frame.height / 2;
      if (px && py) covered++;
    }
  }
  dists.sort((x, y) => x - y);
  const gp = probeGeometry(geo);
  return {
    vertices: dists.length,
    minDistMm: dists.length ? dists[0]! : 0,
    maxDistMm: dists.length ? dists[dists.length - 1]! : 0,
    meanDistMm: dists.length ? dists.reduce((s, x) => s + x, 0) / dists.length : 0,
    penetratingVerts: penetrating,
    penetratingPct: dists.length ? (penetrating / dists.length) * 100 : 0,
    coveragePct: frame && dists.length ? (covered / dists.length) * 100 : null,
    hasSkin: gp.hasSkin,
    badWeightSums: gp.badWeightSums,
  };
}

/* ---- UV probe (nextgen-2 T3.3 spike input) ----
 * Base-UV usability dump: island/texel-density statistics over the
 * geometry's uv attribute. Decides whether UV-painted seams are
 * viable on the inherited Quaternius UVs before any xatlas bake. */

export interface UvProbe {
  hasUv: boolean;
  vertices: number;
  /** uv attribute extent */
  uvRange: [number, number, number, number];
  /** verts whose uv is exactly at a seam-shared position duplicated elsewhere is island work; reported as nonFinite + degenerateUvTris kept simple */
  degenerateUvTris: number;
  triangles: number;
  /** mean texel density: uv-area / world-area summed (1 = world-scale uv) */
  meanTexelDensity: number;
  texelDensityCv: number;
}

export function probeUv(geo: THREE.BufferGeometry): UvProbe {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute | null;
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute | null;
  if (!pos || !uv) {
    return {
      hasUv: false,
      vertices: pos?.count ?? 0,
      uvRange: [0, 0, 0, 0],
      degenerateUvTris: 0,
      triangles: 0,
      meanTexelDensity: 0,
      texelDensityCv: 0,
    };
  }
  const index = geo.getIndex();
  const triCount = index ? index.count / 3 : Math.floor(pos.count / 3);
  let minU = Infinity, minV = Infinity, maxU = -Infinity, maxV = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    minU = Math.min(minU, uv.getX(i)); maxU = Math.max(maxU, uv.getX(i));
    minV = Math.min(minV, uv.getY(i)); maxV = Math.max(maxV, uv.getY(i));
  }
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3();
  const ua = new THREE.Vector2(), ub = new THREE.Vector2(), uc = new THREE.Vector2();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  let degenerate = 0;
  const densities: number[] = [];
  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    pa.fromBufferAttribute(pos, i0); pb.fromBufferAttribute(pos, i1); pc.fromBufferAttribute(pos, i2);
    ua.fromBufferAttribute(uv, i0); ub.fromBufferAttribute(uv, i1); uc.fromBufferAttribute(uv, i2);
    const uvArea =
      Math.abs((ub.x - ua.x) * (uc.y - ua.y) - (uc.x - ua.x) * (ub.y - ua.y)) * 0.5;
    e1.subVectors(pb, pa); e2.subVectors(pc, pa);
    const worldArea = e1.cross(e2).length() * 0.5;
    if (uvArea < 1e-12) degenerate++;
    else if (worldArea > 1e-12) densities.push(uvArea / worldArea);
  }
  const mean = densities.length ? densities.reduce((s, x) => s + x, 0) / densities.length : 0;
  const variance = densities.length
    ? densities.reduce((s, x) => s + (x - mean) * (x - mean), 0) / densities.length
    : 0;
  return {
    hasUv: true,
    vertices: pos.count,
    uvRange: [minU, minV, maxU, maxV],
    degenerateUvTris: degenerate,
    triangles: triCount,
    meanTexelDensity: mean,
    texelDensityCv: mean > 0 ? Math.sqrt(variance) / mean : 0,
  };
}

/* ---- part-vs-part overlap probe (nextgen-2 T5.3) ----
 * The "every P1 found by eye becomes a probe" rule applied to cape/
 * shoulder overlap (batman F10 + superman P2, unprobed in rounds 2-3):
 * signed distance of A's verts to B's surface via a generic BVH
 * (no skin filter — works on drape/loft/shell geometry alike). */

const genericBvhCache = new WeakMap<THREE.BufferGeometry, MeshBVH | null>();

function genericBvh(geo: THREE.BufferGeometry): MeshBVH | null {
  const cached = genericBvhCache.get(geo);
  if (cached !== undefined) return cached;
  let bvh: MeshBVH | null = null;
  if (geo.getIndex()) {
    try {
      bvh = new MeshBVH(geo);
    } catch {
      bvh = null;
    }
  }
  genericBvhCache.set(geo, bvh);
  return bvh;
}

export interface OverlapProbe {
  verts: number;
  meanDistMm: number;
  minDistMm: number;
  maxDistMm: number;
  /** A's verts within epsMm of B's surface */
  overlapVerts: number;
  overlapPct: number;
  /** A's verts on the inside of B (signed distance < 0) */
  penetratingVerts: number;
  penetratingPct: number;
}

export function probeOverlap(
  geoA: THREE.BufferGeometry,
  geoB: THREE.BufferGeometry,
  opts: {
    epsMm?: number;
    /** only probe A's verts within radius of centre (e.g. shoulder zone) */
    region?: { centre: THREE.Vector3; radius: number };
  } = {},
): OverlapProbe {
  const epsMm = opts.epsMm ?? 3;
  const posA = geoA.getAttribute("position") as THREE.BufferAttribute;
  const posB = geoB.getAttribute("position") as THREE.BufferAttribute;
  const idxB = geoB.getIndex();
  const bvh = genericBvh(geoB);
  const dists: number[] = [];
  let overlap = 0, penetrating = 0;
  const v = new THREE.Vector3();
  const target: {
    point: THREE.Vector3;
    distance: number;
    faceIndex: number;
  } = { point: new THREE.Vector3(), distance: 0, faceIndex: -1 };
  const ba = new THREE.Vector3(), bb = new THREE.Vector3(), bc = new THREE.Vector3();
  const fn = new THREE.Vector3();
  for (let i = 0; i < posA.count; i++) {
    v.fromBufferAttribute(posA, i);
    if (opts.region && v.distanceTo(opts.region.centre) > opts.region.radius) continue;
    let dMm: number;
    let signed: number;
    if (bvh && idxB) {
      const info = bvh.closestPointToPoint(v, target);
      if (!info || !info.point || info.faceIndex == null) continue;
      dMm = (info.distance ?? v.distanceTo(info.point)) * 1000;
      const fi = info.faceIndex;
      ba.fromBufferAttribute(posB, idxB.getX(fi * 3));
      bb.fromBufferAttribute(posB, idxB.getX(fi * 3 + 1));
      bc.fromBufferAttribute(posB, idxB.getX(fi * 3 + 2));
      fn.subVectors(bb, ba).cross(new THREE.Vector3().subVectors(bc, ba));
      if (fn.lengthSq() < 1e-14) fn.set(0, 1, 0);
      fn.normalize();
      signed = v.clone().sub(info.point).dot(fn) * 1000;
    } else {
      // brute-force fallback (small geos only)
      let best = Infinity;
      const q = new THREE.Vector3();
      for (let j = 0; j < posB.count; j++) {
        q.fromBufferAttribute(posB, j);
        best = Math.min(best, q.distanceTo(v));
      }
      dMm = best * 1000;
      signed = dMm;
    }
    dists.push(dMm);
    if (dMm <= epsMm) overlap++;
    if (signed < 0) penetrating++;
  }
  dists.sort((x, y) => x - y);
  const n = dists.length;
  return {
    verts: n,
    meanDistMm: n ? dists.reduce((s, x) => s + x, 0) / n : 0,
    minDistMm: n ? dists[0]! : 0,
    maxDistMm: n ? dists[n - 1]! : 0,
    overlapVerts: overlap,
    overlapPct: n ? (overlap / n) * 100 : 0,
    penetratingVerts: penetrating,
    penetratingPct: n ? (penetrating / n) * 100 : 0,
  };
}

/* ---- vertex curvature garnish (nextgen-2 T3.4; Research A §D.3) ----
 * Cotangent-Laplacian mean curvature per vertex (Meyer et al.
 * discrete operators): H from cotangent-weighted neighbour sum
 * normalised by incident area, signed by vertex normal agreement.
 * Positive = convex bulge, negative = concave crease. Pure TS,
 * Node-testable; resolution = vertex density (broad crease shading
 * only — cannot invent panel seams on a smooth torso). */

export function vertexCurvature(geo: THREE.BufferGeometry): Float32Array {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const nor = geo.getAttribute("normal") as THREE.BufferAttribute | null;
  const index = geo.getIndex();
  const triCount = index ? index.count / 3 : Math.floor(pos.count / 3);
  const n = pos.count;
  const lap = new Float32Array(n * 3);
  const weight = new Float64Array(n); // incident area
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3();
  const idx = (t: number, k: number) =>
    index ? index.getX(t * 3 + k) : t * 3 + k;
  const cot = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    // cotangent of angle at a between edges ab, ac
    const ab = b.clone().sub(a), ac = c.clone().sub(a);
    const cross = ab.clone().cross(ac).length();
    const dot = ab.dot(ac);
    return cross > 1e-12 ? dot / cross : 0;
  };
  for (let t = 0; t < triCount; t++) {
    const i0 = idx(t, 0), i1 = idx(t, 1), i2 = idx(t, 2);
    pa.fromBufferAttribute(pos, i0);
    pb.fromBufferAttribute(pos, i1);
    pc.fromBufferAttribute(pos, i2);
    const area =
      pb.clone().sub(pa).cross(pc.clone().sub(pa)).length() * 0.5;
    for (const i of [i0, i1, i2]) weight[i]! += area / 3;
    // edge (i0,i1) weight = cot(angle at i2), etc.
    const edges: [number, number, number][] = [
      [i0, i1, cot(pc, pa, pb)],
      [i1, i2, cot(pa, pb, pc)],
      [i2, i0, cot(pb, pc, pa)],
    ];
    const P = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i);
    for (const [a, b, w] of edges) {
      const d = P(b).sub(P(a));
      lap[a * 3]! += w * d.x;
      lap[a * 3 + 1]! += w * d.y;
      lap[a * 3 + 2]! += w * d.z;
      lap[b * 3]! -= w * d.x;
      lap[b * 3 + 1]! -= w * d.y;
      lap[b * 3 + 2]! -= w * d.z;
    }
  }
  const out = new Float32Array(n);
  const nv = new THREE.Vector3();
  const lv = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const w = weight[i]!;
    if (w <= 1e-12) continue;
    lv.set(lap[i * 3]!, lap[i * 3 + 1]!, lap[i * 3 + 2]!);
    if (nor) nv.fromBufferAttribute(nor, i);
    else nv.set(0, 1, 0);
    // neighbours of a convex surface pull the Laplacian inward
    // (against the normal) -> negate so convex reads positive.
    out[i] = (-lv.dot(nv) / (2 * w)) as number;
  }
  return out;
}
