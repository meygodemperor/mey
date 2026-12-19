import * as THREE from "three";
import { profileSweep } from "./garment";
import {
  guardGeometry,
  latheGeo,
} from "./sculpt";

/**
 * Prop recipes (Phase C.4) — lofted/sculpted assemblies, no naked
 * visible primitives. Construction happens inside sculpt helpers
 * (`@foundry/sculpt` whitelist) and profile sweeps here; components
 * only place the returned geometries. Each builder returns geometry
 * centred as the mount code expects (grip axis +Y through origin).
 */

/** Hand grip/hilt: tapered profile sweep along +Y (length 0.17). */
export function hiltGeometry(): THREE.BufferGeometry {
  const ys = [-0.085, -0.055, -0.02, 0.02, 0.055, 0.085];
  const radii = [0.016, 0.0145, 0.018, 0.018, 0.0145, 0.016];
  const pts = ys.map((y) => new THREE.Vector3(0, y, 0));
  return profileSweep(pts, radii, 12, 1);
}

/** Flat tapered blade via profile sweep along +Y from origin:
 * stations hold full width then taper to a near-point — lofted,
 * no end-shrinkage (sculpted boxes collapse under smoothing). */
function bladeSweep(
  len: number,
  halfW: number,
  halfD: number,
  taperAt = 0.82,
): THREE.BufferGeometry {
  const ys = [0, len * 0.62, len * taperAt, len];
  const radii = [halfW, halfW, halfW * 0.8, halfW * 0.1];
  const pts = ys.map((y) => new THREE.Vector3(0, y, 0));
  return profileSweep(pts, radii, 14, halfD / halfW);
}

/** Energy blade white-hot core (thin tapered slab, y 0..0.86). */
export function energyCoreGeometry(): THREE.BufferGeometry {
  return bladeSweep(0.86, 0.0065, 0.003);
}

/** Energy blade coloured mid layer. */
export function energyMidGeometry(): THREE.BufferGeometry {
  return bladeSweep(0.86, 0.018, 0.006);
}

/** Energy blade soft glow layer (transparent material in scene). */
export function energyGlowGeometry(): THREE.BufferGeometry {
  return bladeSweep(0.86, 0.035, 0.014);
}

/** Energy blade tip: lathe-profile point (mesh squashes z). */
export function energyTipGeometry(): THREE.BufferGeometry {
  return latheGeo(
    [
      [0.018, 0],
      [0.013, 0.04],
      [0.006, 0.07],
      [0.001, 0.09],
    ],
    10,
  );
}

/** Sword blade: tapered sweep slab (y 0..0.8). */
export function swordBladeGeometry(): THREE.BufferGeometry {
  return bladeSweep(0.8, 0.026, 0.006, 0.88);
}

/** Sword polished edge strip along the +X blade edge. */
export function swordEdgeGeometry(): THREE.BufferGeometry {
  const geo = bladeSweep(0.74, 0.0035, 0.0065, 0.88);
  geo.translate(0.027, 0, 0);
  return geo;
}

/** Sword tip: lathe-profile point (mesh squashes z). */
export function swordTipGeometry(): THREE.BufferGeometry {
  return latheGeo(
    [
      [0.026, 0],
      [0.016, 0.045],
      [0.001, 0.1],
    ],
    10,
  );
}

export { guardGeometry };

/** Poster stage disc (Phase F presentation only — never in /render):
 * flat ground catcher for the key-light shadow. Construction buried
 * here per the whitelist pattern; components only place it. */
export function stageDiscGeometry(radius: number, segments = 48): THREE.BufferGeometry {
  return new THREE.CircleGeometry(radius, segments);
}
