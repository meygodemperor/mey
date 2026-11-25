/** The 3D sigil — the three.js scene components and shape-building math.
 * Import via `@meygod/core/three` so consumers without three.js don't pay
 * for it. */
export { default as SigilCanvas } from "../components/three/SigilCanvas";
export { default as SigilScene } from "../components/three/SigilScene";
export {
  SIGIL_PATHS,
  type PointTransform,
  type SigilPathData,
} from "../sigil/paths";
export {
  pathToShape,
  buildSigilShapes,
  COIN_DEPTH,
  COIN_BEVEL_T,
  COIN_BEVEL_S,
  EYE_PROTRUDE,
  EYE_DEPTH,
  type Ring,
  type SigilShapeSet,
} from "../sigil/shapes";
export { SIGIL_BOUNDS, SIGIL_BOX_H, FILL, cameraFitZ } from "../vigil/layout";
