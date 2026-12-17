/**
 * @meymatrix/academy — the MeyMatrix guidance-library engine.
 * Guide types, surface/tag context matching, and dossier assembly.
 * Pure TypeScript; no gating anywhere.
 */
export type {
  Dossier,
  Guide,
  GuideBlock,
  GuideContext,
  GuideKind,
} from "./types.ts";
export {
  assembleDossier,
  matchGuides,
  type AssembleDossierInput,
} from "./match.ts";
