import * as THREE from "three";
import { closestPointOnSurface, type MeasurementPlan } from "./measure";

/**
 * Cloth — parametric cape sheet geometry.
 * Pure TS: no React, no DOM. Moved verbatim from `CharacterModel.tsx`
 * in Phase B (core rescue); the offline drape bake (plan §5 Phase C.5)
 * replaces this authored sheet later. Behaviour identical in Phase B.
 */

export interface CapeParams {
  length: number;
  topWidth: number;
  bottomWidth: number;
  scallops: number;
  foldDepth: number;
  flarePow: number;
  /** scallop wave depth in metres (default 0.095 legacy) */
  scallopDepth?: number;
  /** backward curve of the authored sheet at the hem (default 0.32) */
  backCurve?: number;
  /** drape-settle backward billow accel scale (default 2.4 legacy) */
  billow?: number;
  /** top-corner droop over the shoulders in metres (default 0) */
  shoulderDroop?: number;
  /** hem side-corner point drop in metres (default 0.13 legacy) */
  cornerDrop?: number;
  /** top-edge shoulder curve: corners droop this much below the
   * centre pin line over the first 30% of rows (default 0 legacy;
   * replaces the flat straight top bar behind the neck) */
  topCurve?: number;
  /** authored forward wrap of the top corners over the shoulders in
   * metres (default 0.16 legacy). The wrap is baked into the PINNED
   * top rows, so sphere colliders cannot fix corners that start
   * inside the deltoid — probeOverlap (restart round R4) showed
   * wrap 0.16 + mountZ 0 penetrating 18.9% of shoulder-region verts;
   * reducing the wrap is the direct fix. */
  shoulderWrap?: number;
  /** seat the pinned top rows onto the measured shoulder/trap
   * surface (BVH closest point + normal lift) instead of the
   * authored mount plane (default 0 = legacy). The authored pins
   * float 29–69mm off the trap surface at every mount offset
   * (restart R7 top-row probe) — projection seats the top edge on
   * the body by construction; colliders still guard the drape. */
  seatTop?: number;
  /** normal lift above skin for seated top rows (default 0.009 —
   * just over a 6mm suit offset) */
  seatLift?: number;
}

/** Parametric cape cloth: flare exponent widens the skirt low, fold
 * ripples displace z, scallop waves + corner points cut the hem,
 * top corners wrap forward over the shoulders. Authored in mount
 * space (origin at the shoulder line, cloth hangs −Y, front = +Z). */
export function capeGeometry(p: CapeParams) {
  const rows = 16;
  const cols = 20;
  const positions: number[] = [];
  const colorsArr: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const flare = Math.pow(v, p.flarePow);
    const halfW = (p.topWidth + (p.bottomWidth - p.topWidth) * flare) / 2;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols - 0.5;
      const au = Math.abs(u * 2);
      // scalloped hem: wave cut + pointed side corners, easing in low
      const hem = smooth(0.55, 1, v);
      const scallop =
        p.scallops > 0
          ? Math.pow(Math.abs(Math.sin(Math.PI * p.scallops * (u + 0.5))), 1.4) * (p.scallopDepth ?? 0.095)
          : 0;
      const corner = Math.pow(au, 6) * (p.cornerDrop ?? 0.13);
      const droop = Math.pow(au, 6) * (p.shoulderDroop ?? 0) * (1 - smooth(0, 0.3, v));
      const topArc = Math.pow(au, 2) * (p.topCurve ?? 0) * (1 - smooth(0, 0.3, v));
      const y = -v * p.length - (scallop + corner) * hem - droop - topArc;
      // cloth falls back, then billows; top corners wrap forward
      const z =
        -(0.02 + (p.backCurve ?? 0.32) * v * v) +
        Math.sin(u * Math.PI * 8 + v * 1.5) * p.foldDepth * v +
        Math.pow(au, 2) * (p.shoulderWrap ?? 0.16) * (1 - smooth(0, 0.35, v)) +
        au * 0.05 * v;
      const x = u * 2 * halfW + Math.sin(v * 5 + u * 4) * 0.008 * v;
      positions.push(x, y, z);
      uvs.push(c / cols, 1 - v);
      // fold-valley shading baked as vertex colour (multiplies cloth)
      const shade = 0.8 + 0.2 * (0.5 + 0.5 * Math.sin(u * Math.PI * 8 + v * 1.5));
      colorsArr.push(shade, shade, shade);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = a + cols + 1;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colorsArr, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/* ---- offline deterministic drape bake (Phase C.5) ----
 * Verlet cloth (webcloth2 XPBD pattern, CPU): the authored parametric
 * sheet is the initial condition (fold field + scalloped hem baked
 * in), the top two rows are pinned along the shoulder arc, body
 * section sphere colliders (from the MeasurementPlan) keep cloth off
 * the torso, gravity + a gentle billow settle it. Fixed step count,
 * no randomness: identical output every call (byte-deterministic
 * renders). Baked static geometry — no runtime simulation. */

interface SphereCollider {
  c: THREE.Vector3;
  r: number;
}

export function drapeCapeGeometry(
  p: CapeParams,
  plan: MeasurementPlan,
  mount: THREE.Vector3,
): THREE.BufferGeometry {
  const base = capeGeometry(p);
  const posAttr = base.getAttribute("position") as THREE.BufferAttribute;
  const cols = 20;
  const rows = 16;
  const count = posAttr.count;
  const pos = new Float32Array(posAttr.array as ArrayLike<number>);
  const prev = new Float32Array(pos);
  const pinned = new Uint8Array(count);
  const pinPos = new Float32Array(pos);
  for (let r = 0; r <= 1; r++) {
    for (let c = 0; c <= cols; c++) pinned[r * (cols + 1) + c] = 1;
  }
  // seatTop (restart R7): project the pinned rows onto the measured
  // shoulder surface (skin + lift ≈ just above a bodysuit shell) in
  // mount-local space, before rest lengths are taken — the cloth
  // below then drapes from where the cape actually sits.
  if (p.seatTop) {
    const lift = p.seatLift ?? 0.009;
    const bones = new Set([
      "neck_01", "spine_03", "spine_02",
      "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r",
    ]);
    const world = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      if (!pinned[i]) continue;
      world.set(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!).add(mount);
      const hit = closestPointOnSurface(plan.sources, bones, world);
      if (!hit) continue;
      const seated = hit.point.clone().addScaledVector(hit.normal, lift).sub(mount);
      pos[i * 3] = seated.x;
      pos[i * 3 + 1] = seated.y;
      pos[i * 3 + 2] = seated.z;
      pinPos[i * 3] = seated.x;
      pinPos[i * 3 + 1] = seated.y;
      pinPos[i * 3 + 2] = seated.z;
    }
  }
  const idx = (r: number, c: number) => r * (cols + 1) + c;
  const restLen = (a: number, b: number) => {
    const dx = pos[a * 3] - pos[b * 3];
    const dy = pos[a * 3 + 1] - pos[b * 3 + 1];
    const dz = pos[a * 3 + 2] - pos[b * 3 + 2];
    return Math.hypot(dx, dy, dz);
  };
  // structural rest lengths per segment from the authored sheet
  // (uniform per-row lengths would shrink the flare — edge segments
  // are longer than centre ones and must keep their own rest length)
  const hRest = new Float32Array((rows + 1) * cols);
  const vRest = new Float32Array(rows * (cols + 1));
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c < cols; c++) hRest[r * cols + c] = restLen(idx(r, c), idx(r, c + 1));
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= cols; c++) vRest[r * (cols + 1) + c] = restLen(idx(r, c), idx(r + 1, c));
  }
  // body-section sphere colliders in mount-local space
  const scale = Math.min(1.25, Math.max(0.8, plan.shoulderWidth / 0.424));
  const colliders: SphereCollider[] = [];
  const addCollider = (bone: string, r: number) => {
    const bp = plan.pos(bone);
    if (bp) colliders.push({ c: bp.clone().sub(mount), r: r * scale });
  };
  addCollider("neck_01", 0.085);
  addCollider("spine_03", 0.145);
  addCollider("spine_02", 0.155);
  addCollider("spine_01", 0.165);
  addCollider("pelvis", 0.175);
  addCollider("upperarm_l", 0.075);
  addCollider("upperarm_r", 0.075);

  const dt2 = 1 / 3600;
  const gravityY = -5.5;
  const damping = 0.985;
  const steps = 110;
  const passes = 3;
  const next = new Float32Array(count * 3);
  const satisfy = (ia: number, ib: number, rest: number) => {
    const ax = ia * 3, bx = ib * 3;
    let dx = pos[bx] - pos[ax];
    let dy = pos[bx + 1] - pos[ax + 1];
    let dz = pos[bx + 2] - pos[ax + 2];
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 1e-9) return;
    const diff = ((dist - rest) / dist) * 0.5;
    dx *= diff; dy *= diff; dz *= diff;
    const pa = pinned[ia] === 1, pb = pinned[ib] === 1;
    if (pa && pb) return;
    // dx points a->b scaled by (dist-rest)/dist*0.5: stretched means
    // pull together (a toward b, b toward a), compressed means push apart
    if (!pa) { pos[ax] += dx * (pb ? 2 : 1); pos[ax + 1] += dy * (pb ? 2 : 1); pos[ax + 2] += dz * (pb ? 2 : 1); }
    if (!pb) { pos[bx] -= dx * (pa ? 2 : 1); pos[bx + 1] -= dy * (pa ? 2 : 1); pos[bx + 2] -= dz * (pa ? 2 : 1); }
  };
  for (let step = 0; step < steps; step++) {
    for (let i = 0; i < count; i++) {
      if (pinned[i]) {
        next[i * 3] = pinPos[i * 3];
        next[i * 3 + 1] = pinPos[i * 3 + 1];
        next[i * 3 + 2] = pinPos[i * 3 + 2];
        continue;
      }
      const r = Math.floor(i / (cols + 1));
      const v = r / rows;
      const billowZ = -(p.billow ?? 2.4) * v * v; // backward flare clears posed thighs
      for (let k = 0; k < 3; k++) {
        const acc = k === 1 ? gravityY : k === 2 ? billowZ : 0;
        next[i * 3 + k] =
          pos[i * 3 + k] +
          (pos[i * 3 + k] - prev[i * 3 + k]) * damping +
          acc * dt2;
      }
    }
    prev.set(pos);
    pos.set(next);
    for (let pass = 0; pass < passes; pass++) {
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c < cols; c++) satisfy(idx(r, c), idx(r, c + 1), hRest[r * cols + c]);
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c <= cols; c++) satisfy(idx(r, c), idx(r + 1, c), vRest[r * (cols + 1) + c]);
      }
      for (const col of colliders) {
        for (let i = 0; i < count; i++) {
          if (pinned[i]) continue;
          const dx = pos[i * 3] - col.c.x;
          const dy = pos[i * 3 + 1] - col.c.y;
          const dz = pos[i * 3 + 2] - col.c.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < col.r * col.r && d2 > 1e-12) {
            const d = Math.sqrt(d2);
            const push = (col.r - d) / d;
            pos[i * 3] += dx * push;
            pos[i * 3 + 1] += dy * push;
            pos[i * 3 + 2] += dz * push;
          }
        }
      }
    }
  }
  // Post-settle flare: gravity pulls the hem in from the authored
  // bottomWidth; widen x progressively toward the hem to restore the
  // authored silhouette (and clear the posed thighs at the sides).
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / (cols + 1));
    const v = r / rows;
    pos[i * 3] *= 1 + 0.52 * v;
  }
  const geo = base.clone();
  (geo.getAttribute("position") as THREE.BufferAttribute).array.set(pos);
  (geo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}
