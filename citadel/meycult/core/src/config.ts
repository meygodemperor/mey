import {
  registerBrand,
  BUILTIN_BRANDS,
  type MeyCustomizeConfig,
  type MeyBrandComponents,
  type MeyBrand,
} from "@meygod/core";
import MeyCultBackground from "./components/MeyCultBackground";

/* ------------------------------------------------------------------ */
/* MeyBrand registration                                                */
/*                                                                     */
/* Registration lives here — not in a side-effect-only module — so it  */
/* is always retained: every consumer imports MEYCULT_CONFIG, which    */
/* forces this module to evaluate and register the brand. A bare      */
/* `import "./brand"` gets tree-shaken away by the bundler.          */
/* ------------------------------------------------------------------ */

const meycultComponents: MeyBrandComponents = {
  ...BUILTIN_BRANDS.meycult.components,
  Background: MeyCultBackground,
};

/**
 * The MeyCult brand — the built-in `meycult` tokens PLUS its own
 * implementation overrides. Here it swaps the default background for the
 * pyramid-born canvas stage (wall, glyph runes, veil fog, ash, breath).
 */
export const meycult: MeyBrand = registerBrand({
  ...BUILTIN_BRANDS.meycult,
  components: meycultComponents,
});

/**
 * The MeyCult broad→specific mapping.
 *
 * Maps the broad `meycult` brand (in @meygod/core) to its concrete
 * app config: the fonts, ambient effects, and named presets.
 * Any meycult app (the landing now, the full PWA later) reuses this.
 */
export const MEYCULT_FONTS = {
  heading: [
    { key: "rajdhani", label: "Rajdhani", cssVar: "var(--font-load-rajdhani)" },
    { key: "chakra", label: "Chakra Petch", cssVar: "var(--font-load-chakra)" },
  ],
  body: [
    { key: "grotesk", label: "Space Grotesk", cssVar: "var(--font-load-grotesk)" },
  ],
  logo: [
    { key: "chakra", label: "Chakra Petch", cssVar: "var(--font-load-chakra)" },
  ],
  hero: [
    { key: "rocker", label: "New Rocker", cssVar: "var(--font-load-rocker)" },
    { key: "rajdhani", label: "Rajdhani", cssVar: "var(--font-load-rajdhani)" },
  ],
} as const;

export const MEYCULT_EFFECTS = [
  { id: "wall", label: "Pyramid Wall", hint: "baked basalt courses" },
  { id: "runes", label: "Glyph Runes", hint: "rising egyptian glyphs" },
  { id: "veil", label: "Veil Fog", hint: "golden ground mist" },
  { id: "ash", label: "Ash Flow", hint: "ember flow-field streaks" },
  { id: "breath", label: "Breath Vignette", hint: "slow cavern breathing" },
];

export const MEYCULT_PRESETS = {
  Illuminati: {
    accent: "#ffe600",
    accent2: "#ffb000",
    effects: ["wall", "runes", "veil", "ash", "breath"],
  },
  Cathedral: {
    accent: "#f0c040",
    accent2: "#ffe600",
    effects: ["wall", "veil", "breath"],
  },
  Oracle: {
    accent: "#ffb000",
    accent2: "#ffe600",
    effects: ["runes", "ash", "breath"],
  },
};

/** The ready-made MeyCult app config. */
export const MEYCULT_CONFIG: MeyCustomizeConfig = {
  storageKey: "meycult-theme-v1",
  defaultBrand: meycult.name,
  fonts: {
    heading: [...MEYCULT_FONTS.heading],
    body: [...MEYCULT_FONTS.body],
    logo: [...MEYCULT_FONTS.logo],
    hero: [...MEYCULT_FONTS.hero],
  },
  effects: MEYCULT_EFFECTS,
  presets: MEYCULT_PRESETS,
  defaultPreset: "Illuminati",
  /* The canonical MeyCult setup. */
  defaults: {
    brand: "meycult",
    preset: "Illuminati",
    accent: "#ffe600",
    accent2: "#ffb000",
    headingFont: "rajdhani",
    bodyFont: "grotesk",
    logoFont: "chakra",
    heroFont: "rocker",
    effects: ["wall", "runes", "veil", "ash", "breath"],
    density: 66,
    speed: 0.7,
    opacity: 0.85,
    motion: "full",
    grain: true,
    logoGlow: 2,
  },
};
