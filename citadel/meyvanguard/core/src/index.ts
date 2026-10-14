/**
 * @meyvanguard/core — the reusable MeyVanguard layer.
 *
 * Consumed by the inspiration landing now and the vanguard PWA later. It carries
 * the vanguard brand constants, the MeyVanguardEye mascot, the MeyWordmark, and the
 * broad→specific customize mapping onto @meygod/core's `vanguard` brand.
 *
 * Importing this package registers the MeyVanguard brand (with its Background
 * override) as a side effect of `./config`, which every consumer imports.
 */

export * from "./brand";
export {
  MEYVANGUARD_CONFIG,
  MEYVANGUARD_FONTS,
  MEYVANGUARD_EFFECTS,
  MEYVANGUARD_PRESETS,
  vanguard,
} from "./config";

export { default as MeyVanguardEye, type MeyVanguardEyeProps, type MeyVanguardLogoVariant } from "./components/MeyVanguardEye";
export { default as MeyVanguardBackground } from "./components/MeyVanguardBackground";
export { default as MeyVanguardTablet, type MeyVanguardTabletProps } from "./components/MeyVanguardTablet";
export { default as MeyVanguardCard } from "./components/MeyVanguardCard";
export { default as MeyVanguardButton, type MeyVanguardButtonProps } from "./components/MeyVanguardButton";
export { default as MeyVanguardLedger, type MeyVanguardLedgerProps } from "./components/MeyVanguardLedger";
export { default as MeyVanguardMasterTitle } from "./components/MeyVanguardMasterTitle";
export { default as MeyVanguardPaper, type MeyVanguardPaperProps } from "./components/MeyVanguardPaper";
export { default as MeyWordmark, type MeyWordmarkProps } from "./components/MeyWordmark";
