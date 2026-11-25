/**
 * @meymatrix/ui/meycult — the MeyCult enterprise layer.
 *
 * The seven-cult canon, its lore and depth, the brand constants, the
 * ready-made customize config, and the landing / control compositions —
 * all built on the `agency` element of @meymatrix/ui.
 */

export {
  MEYCULT_NAME,
  MEYCULT_FIRST,
  MEYCULT_SECOND,
  MEYCULT_TAGLINE,
  MEYCULT_DESCRIPTION,
  MEYCULT_DOMAIN,
  MEYCULT_BRAND,
} from "./brand";
export { COLORS, GLOW, GRADIENTS, FONTS } from "./tokens";
export {
  MEY_CULTS,
  MEY_CULT_ORDER,
  MEYCULT_OWNER_EYE,
  getCult,
  meyCultsInCanonOrder,
  type MeyCultCanon,
} from "./cults";
export { MEY_CULT_LORE, getCultLore, type MeyCultLore } from "./lore";
export {
  MEY_CULT_DEPTH,
  getCultDepth,
  type MeyCultDepth,
  type MeyDepthSection,
} from "./depth";
export {
  UNVEIL_AT,
  UNVEIL_TZ,
  UNVEIL_DEFAULT_ISO,
  LIVE_WINDOW_MS,
  unveilPhase,
  unveilDayLabel,
  unveilLocalLabel,
  diffParts,
  pad2,
  angelRuns,
  type UnveilPhase,
  type CountdownParts,
} from "./unveil";
export {
  MEYCULT_CONFIG,
  MEYCULT_FONTS,
  MEYCULT_EFFECTS,
  MEYCULT_PRESETS,
} from "./config";

export {
  MeyOwnerTagProvider,
  useMeyOwnerTag,
  type MeyOwnerTag,
  type MeyOwnerTagProviderProps,
} from "./MeyOwnerTag";
export { default as MeyCultHero } from "./MeyCultHero";
export { default as MeyCultInterlude } from "./MeyCultInterlude";
export { default as MeyCultSection, type MeyCultSectionProps } from "./MeyCultSection";
export { default as MeyCultLanding, type MeyCultLandingProps } from "./MeyCultLanding";
export { default as MeyCultControl, type MeyCultControlProps } from "./MeyCultControl";
export { MeyCultDownloadApp } from "./MeyCultDownloadApp";
export { default as MeyUnveilCountdown, type MeyUnveilCountdownProps } from "./MeyUnveilCountdown";
