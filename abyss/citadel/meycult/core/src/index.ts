/**
 * @meycult/core — the reusable MeyCult layer.
 *
 * Consumed by @meycult/app now and the full PWA later. It carries the
 * MeyCult brand constants, tokens, the seven-cult canon, the Mey* brand
 * components, the landing (hero + seven cult sections), the multi-eye nav
 * with per-page owner tags, and the broad→specific customize mapping onto
 * @meygod/core's `meycult` brand.
 *
 * Importing this package registers the MeyCult brand (with its Background
 * override) as a side effect of `./config`, which every consumer imports.
 */

export * from "./brand";
export { COLORS, GLOW, GRADIENTS, FONTS } from "./tokens";
export { MEYCULT_CONFIG, MEYCULT_FONTS, MEYCULT_EFFECTS, MEYCULT_PRESETS, meycult } from "./config";
export { MEY_CULTS, MEYCULT_OWNER_EYE, getCult, type MeyCultCanon } from "./cults";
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

export { default as MeyCultEye, type MeyCultEyeProps } from "./components/MeyCultEye";
export { default as MeyWordmark, type MeyWordmarkProps } from "./components/MeyWordmark";
export { default as MeyLogo, type MeyLogoProps } from "./components/MeyLogo";
export { default as MeySigil, type MeySigilProps } from "./components/MeySigil";
export { default as MeyLaunchButton, type MeyLaunchButtonProps } from "./components/MeyLaunchButton";
export { default as MeyCornerGlow } from "./components/MeyCornerGlow";
export {
  MeyInfluenceIcon,
  MeyFateIcon,
  MeyInfluenceText,
  MeyFateText,
  type MeyTokenIconProps,
} from "./components/MeyTokenIcons";
export {
  default as MeyCultButton,
  type MeyCultButtonProps,
  type MeyCultButtonVariant,
  type MeyCultButtonSize,
} from "./components/MeyCultButton";
export {
  default as MeyCultCard,
  type MeyCultCardProps,
  type MeyCultCardVariant,
} from "./components/MeyCultCard";
export { default as MeyCultBackground } from "./components/MeyCultBackground";
export { default as MeyCultHero } from "./components/MeyCultHero";
export { default as MeyCultSection, type MeyCultSectionProps } from "./components/MeyCultSection";
export { default as MeyCultLanding } from "./components/MeyCultLanding";
export { default as MeyCultInterlude } from "./components/MeyCultInterlude";
export { default as MeyUnveilRibbon } from "./components/MeyUnveilRibbon";
export {
  default as MeyCultNav,
  meyCultNavSeats,
  type MeyCultNavProps,
  type MeyCultNavSeats,
} from "./components/MeyCultNav";
export { default as MeyCountdown, type MeyCountdownProps } from "./components/MeyCountdown";
export { default as MeyCultTablet, type MeyCultTabletProps } from "./components/MeyCultTablet";
export { default as MeyGlyphCard, type MeyGlyphCardProps } from "./components/MeyGlyphCard";
export { default as MeyCultDivider, type MeyCultDividerProps } from "./components/MeyCultDivider";
export {
  default as MeyCultBoosterPack,
  type MeyCultBoosterPackProps,
} from "./components/MeyCultBoosterPack";
export {
  default as MeyCultControl,
  type MeyCultControlProps,
} from "./components/MeyCultControl";
export { default as MeyCultDownloadApp } from "./components/MeyCultDownloadApp";
export { default as MeyUnveilCountdown, type MeyUnveilCountdownProps } from "./components/MeyUnveilCountdown";
export { default as MeyCultName, type MeyCultNameProps } from "./components/MeyCultName";
export { default as MeyCryptoName, type MeyCryptoNameProps } from "./components/MeyCryptoName";
export {
  MeyOwnerTagProvider,
  useOwnerTag,
  type MeyOwnerTag,
  type MeyOwnerTagProviderProps,
} from "./components/MeyOwnerTag";

// --- Control-page kit (Bazaar, Treasury, Prophecy, …) ----------------------
export {
  default as MeyControlShell,
  type MeyControlShellProps,
} from "./components/MeyControlShell";
export {
  default as MeyControlTabs,
  type MeyControlTabsProps,
  type MeyControlTab,
} from "./components/MeyControlTabs";
export {
  default as MeyCoinTile,
  type MeyCoinTileProps,
} from "./components/MeyCoinTile";
export {
  default as MeyControlTable,
  type MeyControlTableProps,
  type MeyControlColumn,
} from "./components/MeyControlTable";
export {
  default as MeyTarotCard,
  type MeyTarotCardProps,
  type MeyTarotRarity,
} from "./components/MeyTarotCard";
