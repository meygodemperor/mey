/**
 * @deprecated Phase B moved the implementation to pure-TS modules
 * under `src/foundry/` (plan §4): measure.ts (MeasurementPlan),
 * garment.ts (shells), sculpt.ts (SDF toolkit + weight transfer).
 * This shim is retained so existing `@/lib/generation` imports keep
 * working; new code should import from `@/foundry/*` directly.
 */
export {
  buildMeasurementPlan,
  emptyMeasurementPlan,
  findSkeleton,
  restBonePos,
  type MeasurementPlan,
  type NearestVertHit,
  type RestInverses,
  type ShellSourceLike,
} from "@/foundry/measure";
export {
  transferSkinWeights,
  sdEllipsoid,
  sdRoundBox,
  smin,
  ssub,
  sculptToSDF,
  sculptedBoxGeo,
  latheGeo,
  type SDF,
} from "@/foundry/sculpt";
export {
  bindToBodySkeleton,
  shellSourcesFrom,
  smoothPositions,
  extractShellGeometries,
  subdivideWeighted,
  loftBandGeometry,
  profileSweep,
  projectToSurface,
  bodysuitGeometry,
  BARE_BONE_RE,
  type ShellSource,
  type LoftBandSpec,
} from "@/foundry/garment";
export {
  probeGeometry,
  probeMask,
  summarizeProbe,
  type GeometryProbe,
  type MaskProbe,
} from "@/foundry/probe";
export { capeGeometry, type CapeParams } from "@/foundry/cloth";
export {
  applyFKPose,
  collectSkeletonBones,
  type PoseBoneMap,
} from "@/foundry/pose";
