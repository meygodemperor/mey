/**
 * @meygod/core — the shared MeyGOD library.
 *
 * Core design pattern: consume components through the `Mey*` proxy layer.
 * Every proxy accepts a `brand` (an enterprise) and resolves its look from
 * that brand's tokens — so the same component is reused and re-skinned
 * across enterprises without forking markup.
 */

// --- Foundation ------------------------------------------------------------
export { cn } from "./cn";
export * from "./tokens";
export * from "./brand";
export * from "./glyphs";
export {
  MEY_FONT_REGISTRY,
  meyFont,
  meyFontsForRole,
  type MeyFontFace,
} from "./fonts/registry";
export { meyFontLoadPlan, type MeyFontLoadPlan } from "./fonts/plan";

// --- MeyBrand system --------------------------------------------------------
export {
  BUILTIN_BRANDS,
  BRANDS,
  registerBrand,
  listBrands,
  getBrand,
  getEyeStyle,
  resolveMeyComponent,
  type MeyBrand,
  type MeyEmblem,
  type BuiltinEmblemName,
  type MeyBrandNavStyle,
  type MeyBrandBackgroundStyle,
  type MeyBrandInspirationStyle,
  type MeyBrandEyeStyle,
  type MeyBrandStageConfig,
  type MeyBrandPreset,
  type MeyFontRole,
  type MeyBrandComponents,
  type MeySlotProps,
} from "./brands";

// --- Mey* proxy components (brand-aware) ---------------------------------
export { MeyNav, type MeyNavItem, type MeyNavProps, type MeyNavLinkProps } from "./components/MeyNav";
export { MeyStdNav, type MeyStdNavItem, type MeyStdNavAlign, type MeyStdNavProps } from "./components/MeyStdNav";
export { MeyFooter, type MeyFooterProps, type MeyFooterLink } from "./components/MeyFooter";
export { MeyButton, type MeyButtonProps, type MeyButtonSize, type MeyButtonTone } from "./components/MeyButton";
export { MeyBackground, type MeyBackgroundProps } from "./components/MeyBackground";

// --- Inspiration shell + customize system ----------------------------------
export {
  MeyInspiration,
  type MeyInspirationProps,
  type MeyInspirationApi,
} from "./components/MeyInspiration";
export {
  MeyShrineNav,
  type MeyShrineNavProps,
  type MeyShrineSigil,
} from "./components/MeyShrineNav";
export {
  MeySpellSequence,
  type MeySpellSequenceProps,
  type MeySpellGlyph,
} from "./components/MeySpellSequence";
export {
  MeySpellButton,
  type MeySpellButtonProps,
  type MeySpellButtonSize,
} from "./components/MeySpellButton";
export {
  MeySpellStamp,
  type MeySpellStampProps,
} from "./components/MeySpellStamp";
export {
  MeyEyeCarousel,
  type MeyEyeCarouselProps,
  type MeyEyeCarouselItem,
} from "./components/MeyEyeCarousel";
export {
  MeyCastSpellCard,
  MeyManifestSpellCard,
  type MeyCastSpellCardProps,
  type MeyManifestSpellCardProps,
} from "./components/MeyCastSpellCard";
export {
  MeyScoreCard,
  type MeyScoreCardProps,
} from "./components/MeyScoreCard";
export { MeyTablet, type MeyTabletProps } from "./components/MeyTablet";
export { MeyCard, type MeyCardProps } from "./components/MeyCard";
export { MeyLedger, type MeyLedgerProps, type MeyLedgerColumn } from "./components/MeyLedger";
export { MeyTagBox, type MeyTagBoxProps } from "./components/MeyTagBox";
export { MeyMasterTitle, type MeyMasterTitleProps } from "./components/MeyMasterTitle";
export {
  default as MeyMandala,
  type MeyMandalaProps,
  type MandalaSlotId,
} from "./components/MeyMandala";
export { default as MeyRankBox, type MeyRankBoxProps } from "./components/MeyRankBox";
export { MeyDotsSeal, MeyReveal, MeyTicker } from "./components/comic";
export {
  MeyBrandProvider,
  useMeyBrand,
  type MeyBrandProviderProps,
} from "./components/MeyBrandProvider";
export {
  MeyStageProvider,
  useMeyStage,
  type MeyStageProviderProps,
  type MeyStageDefaults,
} from "./components/MeyStageContext";
export {
  MeyShell,
  type MeyShellProps,
  type MeyShellApi,
} from "./components/MeyShell";
export {
  MeyCustomizeProvider,
  useMeyCustomize,
  type MeyCustomizeConfig,
  type MeyFontOption,
  type MeyEffectOption,
} from "./components/MeyCustomizeProvider";
export { MeyCustomizeTab, type MeyCustomizeTabProps } from "./components/MeyCustomizeTab";
export { MeyCustomize, type MeyCustomizeProps } from "./components/MeyCustomize";

// --- MeyEye sigil system ----------------------------------------------------
export { MeyEye, type MeyEyeProps, type MeyEyeBrand } from "./eye";
export { type MeyEyeSpec, type MeyEyeSurroundLayer } from "./eye/brands";

// --- Motion policy ----------------------------------------------------------
export { toEyeMotion, motionAllowed, type MeyMotion } from "./lib/motion";

// --- MeyBrand-aware primitives & effects ------------------------------------
export { default as MeyBrandName } from "./components/MeyBrandName";
export { default as MeyPose, type MeyPoseProps } from "./components/MeyPose";
export { default as MeySigil } from "./sigil/MeySigil";
export { MeyMatrixBackground, type MeyMatrixBackgroundProps } from "./backgrounds/MeyMatrixBackground";
export { MeyBorderBeam } from "./components/ui/MeyBorderBeam";

// --- MeySigil path data (for brand-level MeySigil components) --------------------
export * as cultSigilPaths from "./sigils/cult.paths";

// --- MeyGOD landing system (Religion of Superheroes) -----------------------
export { default as MeyWordmark } from "./components/MeyWordmark";
export {
  default as MeyBackgroundStage,
  MEYGOD_EFFECTS,
  type MeyBackgroundStageProps,
} from "./components/landing/MeyBackgroundStage";
export { default as MeyPrintField, type MeyPrintFieldProps } from "./components/landing/MeyPrintField";
export {
  MeyGodHeroSection,
  MeyGodHero,
  MeyGodProofStrip,
  MeyGodTenetsTicker,
  MeyGodAllySection,
  MeyGodTrialBoard,
  MeyGodQuestCard,
  MeyGodSagaTeaser,
  MeyGodRankLadder,
  MeyGodStreakChain,
  MeyGodBreathPacer,
  MeyGodSupplyRows,
  MeyGodPowerSeedlings,
  MeyGodCrisisClock,
  MeyGodCompanionBubble,
  MeyGodDebrief,
  MeyGodAbyssTeaser,
  MeyDefaultAccent,
  type MeyGodHeroProps,
} from "./components/landing/LandingSections";
export { MeyAllies, type MeyAllyConfig } from "./components/landing/allies";

// --- MeyTeaser system (generic teaser showcase + countdown) -----------------
export {
  MeyTeaser,
  type MeyTeaserProps,
  type MeyTeaserApi,
  type MeyTeaserSlot,
  type MeyTeaserLinkProps,
} from "./components/teaser/MeyTeaser";
export {
  MeyTeaserCountdown,
  type MeyTeaserCountdownProps,
  type MeyTeaserCountdownApi,
  type MeyTeaserCell,
  type MeyTeaserCountdownLinkProps,
} from "./components/teaser/MeyTeaserCountdown";
export { teaserEyeBrand } from "./components/teaser/eye-of";
export {
  diffParts,
  pad2,
  teaserPhase,
  parseTeaserTarget,
  isAngelValue,
  angelRuns,
  formatTeaserDayLabel,
  formatTeaserLocalLabel,
  type TeaserParts,
  type TeaserPhase,
} from "./lib/teaser-date";
export { useTeaserCountdown, useTeaserPhase } from "./lib/use-teaser-countdown";

// --- MeyQR (dynamic sigil-centered QR) -------------------------------------
export { MeyQR, type MeyQRProps } from "./qr/MeyQR";
export { qrSvg, qrContrast, type QrSvgOpts } from "./qr/render";
export { qrLayout, QR_QUIET_ZONE, type QrLayout } from "./qr/layout";

// --- The trials domain ------------------------------------------------------
// Also available as `@meygod/core/trials`.
export * from "./trials";

// --- The datastore contract -------------------------------------------------
// Generated Supabase types and row ↔ domain mappers for the Mey monolith.
// Also available as `@meygod/core/db`.
export type {
  Database,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "./db/database.types";
export {
  rowToTrialEntry,
  entryToRow,
  markPatch,
  notePatch,
  castPatch,
  abyssPatch,
  sealToRow,
  type TrialEntryRow,
  type TrialEntryInsert,
  type TrialEntryUpdate,
  type TrialSealRow,
  type TrialSealInsert,
} from "./db/trial-rows";
