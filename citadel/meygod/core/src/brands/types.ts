import type { ComponentType, CSSProperties } from "react";

/**
 * MeyBrand system — the core design pattern of @meygod/core.
 *
 * A brand is more than a token map. It carries:
 *   • cssVars        — CSS custom properties (re-skin)
 *   • nav / background / inspiration — per-surface presets (re-style)
 *   • components     — implementation overrides (re-build)
 *
 * Any `Mey*` component resolves its implementation through the active brand,
 * so a brand can radically and fundamentally alter a component — e.g. a CSS
 * background vs a canvas one — without forking the call sites.
 */

export interface MeyBrandNavStyle {
  /** Container background. */
  bg: string;
  /** Container border. */
  border: string;
  /** Container box-shadow. */
  shadow: string;
  /** Accent hairline gradient along the top edge. */
  hairline: string;
  /** Animated border-beam color. */
  beamColor: string;
}

export interface MeyBrandBackgroundStyle {
  /** Matrix-rain glyph color. */
  color: string;
  /** Whether the drifting glow orbs render by default. */
  glow: boolean;
  /** Ambient effect ids this brand favors by default (broad preset). */
  effects?: string[];
  /**
   * Rendering strategy for the ambient background. "matrix" (default) is the
   * canvas rain; a brand that supplies `components.Background` owns the
   * strategy entirely (css, canvas, webgl, none…).
   */
  strategy?: "matrix" | "css" | "canvas" | "webgl" | "none";
}

/**
 * Surface presets for inspiration landing pages. These are consumed by
 * `MeyInspiration` and the section primitives so an enterprise can be
 * re-skinned without forking markup.
 */
export interface MeyBrandInspirationStyle {
  /** Page background (flat color behind everything). */
  pageBg: string;
  /** Browser color-scheme for the page (scrollbars, form controls). */
  colorScheme?: "light" | "dark";
  /** Elevated card surface. */
  cardBg: string;
  /** Card border. */
  cardBorder: string;
  /** Alternate (banded) section background. */
  sectionAlt: string;
  /** Chip / pill background. */
  chipBg: string;
  /** Chip / pill text. */
  chipText: string;
  /** Hero headline glow (text-shadow). */
  heroGlow: string;
  /** MeyWordmark accent glow (drop-shadow). */
  markGlow: string;
}

/**
 * MeyEye defaults for an enterprise. The "sticker" skin is the reference:
 * an enterprise can turn the die-cut outline on for every eye in its tree
 * without forking the component. Components resolve these through the active
 * brand context unless a call site passes an explicit prop.
 */
export interface MeyBrandEyeStyle {
  /** Die-cut sticker outline: white ring + black ring hugging the silhouette.
   * `true` uses the computed geometry (always size-relative); an object may
   * only override the white fill / black edge colors. */
  sticker?: boolean | { fill?: string; edge?: string };
}

/** Font roles the design system can wire to CSS variables. */
export type MeyFontRole = "heading" | "body" | "mono" | "logo" | "hero" | "god";

/**
 * What a brand needs for its non-customize "stage" shell.
 *
 * This is the pruning contract: an app that renders a brand statically reads
 * `stage` to load ONLY the fonts it renders with and render ONLY the effects it
 * uses — instead of shipping the full customize catalog (all fonts, all FX).
 * Values here are the brand's canonical defaults; a stage/app may override.
 */
export interface MeyBrandStageConfig {
  /** Font role → CSS value the app has loaded, e.g.
   * `{ heading: "var(--font-load-oswald)" }`. Apps load fonts under these vars. */
  fonts?: Partial<Record<MeyFontRole, string>>;
  /** Ambient background effect ids the stage renders by default. */
  effects?: string[];
  /** Background particle density 0-100. */
  density?: number;
  /** Background animation speed multiplier. */
  speed?: number;
  /** Background effect opacity 0-1. */
  opacity?: number;
}

/** Broad preset — a named bundle an enterprise ships as its default look. */
export interface MeyBrandPreset {
  /** Preset name (e.g. "HammerPink"). */
  name: string;
  /** Hero/display font family. */
  heroFont?: string;
  /** Accent override. */
  accent?: string;
  /** Secondary accent override. */
  accent2?: string;
  /** Preferred background effect ids. */
  effects?: string[];
}

/** Props every slot / override renderer receives. */
export interface MeySlotProps {
  /** The resolved brand. */
  brand: MeyBrand;
  /** Motion policy from the theme engine. */
  motion: "auto" | "full" | "calm" | "off";
  className?: string;
  /** Extra props the call site forwards (component-specific). */
  [key: string]: unknown;
}

/**
 * Implementation overrides. A brand may replace any `Mey*` component or any
 * named slot. Keys are the component/slot names (e.g. "MeyButton",
 * "MeyBackground", "Background", "Footer"). Values are React components.
 */
export interface MeyBrandComponents {
  MeyButton?: ComponentType<Record<string, unknown>>;
  MeyNav?: ComponentType<Record<string, unknown>>;
  MeyStdNav?: ComponentType<Record<string, unknown>>;
  MeyFooter?: ComponentType<Record<string, unknown>>;
  MeyBackground?: ComponentType<Record<string, unknown>>;
  MeyShrineNav?: ComponentType<Record<string, unknown>>;
  MeySpellSequence?: ComponentType<Record<string, unknown>>;
  MeySpellButton?: ComponentType<Record<string, unknown>>;
  MeySpellStamp?: ComponentType<Record<string, unknown>>;
  MeyEyeCarousel?: ComponentType<Record<string, unknown>>;
  MeyCastSpellCard?: ComponentType<Record<string, unknown>>;
  MeyManifestSpellCard?: ComponentType<Record<string, unknown>>;
  MeyScoreCard?: ComponentType<Record<string, unknown>>;
  MeyTablet?: ComponentType<Record<string, unknown>>;
  MeyCard?: ComponentType<Record<string, unknown>>;
  MeyLedger?: ComponentType<Record<string, unknown>>;
  MeyTagBox?: ComponentType<Record<string, unknown>>;
  MeyMasterTitle?: ComponentType<Record<string, unknown>>;
  MeyInspiration?: ComponentType<Record<string, unknown>>;
  /** The generic teaser showcase section. */
  MeyTeaser?: ComponentType<Record<string, unknown>>;
  /** The generic teaser countdown ticker. */
  MeyTeaserCountdown?: ComponentType<Record<string, unknown>>;
  /** The full-viewport ambient background layer. */
  Background?: ComponentType<Record<string, unknown>>;
  [slot: string]: ComponentType<Record<string, unknown>> | undefined;
}

export interface MeyBrand {
  /** Stable key — also the registry key. */
  name: string;
  /** Human label for pickers. */
  label: string;
  /** One-line blurb for pickers. */
  blurb: string;
  /** CSS custom properties applied to the proxy's wrapper element. */
  cssVars: CSSProperties;
  nav: MeyBrandNavStyle;
  background: MeyBrandBackgroundStyle;
  inspiration: MeyBrandInspirationStyle;
  /** MeyEye / sigil defaults for this enterprise (sticker skin, …). */
  eye?: MeyBrandEyeStyle;
  /** What the static stage shell needs (fonts to load, effects to render). */
  stage?: MeyBrandStageConfig;
  /** Broad presets offered by this enterprise. */
  presets?: MeyBrandPreset[];
  /** Implementation overrides — re-build, not just re-skin. */
  components?: MeyBrandComponents;
}
