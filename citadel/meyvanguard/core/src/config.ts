import {
  registerBrand,
  BUILTIN_BRANDS,
  type MeyCustomizeConfig,
  type MeyBrandComponents,
  type MeyBrand,
} from "@meygod/core";
import MeyVanguardBackground from "./components/MeyVanguardBackground";
import MeyVanguardTablet from "./components/MeyVanguardTablet";
import MeyVanguardCard from "./components/MeyVanguardCard";
import MeyVanguardButton from "./components/MeyVanguardButton";
import MeyVanguardLedger from "./components/MeyVanguardLedger";
import MeyVanguardMasterTitle from "./components/MeyVanguardMasterTitle";

/* ------------------------------------------------------------------ */
/* MeyBrand registration                                                */
/*                                                                     */
/* Registration lives here — not in a side-effect-only module — so it  */
/* is always retained: every consumer imports MEYVANGUARD_CONFIG, which    */
/* forces this module to evaluate and register the brand. A bare      */
/* `import "./brand"` gets tree-shaken away by the bundler.          */
/* ------------------------------------------------------------------ */

const vanguardComponents: MeyBrandComponents = {
  ...BUILTIN_BRANDS.vanguard.components,
  Background: MeyVanguardBackground,
  MeyTablet: MeyVanguardTablet as unknown as MeyBrandComponents["MeyTablet"],
  MeyCard: MeyVanguardCard as unknown as MeyBrandComponents["MeyCard"],
  MeyButton: MeyVanguardButton as unknown as MeyBrandComponents["MeyButton"],
  MeyLedger: MeyVanguardLedger as unknown as MeyBrandComponents["MeyLedger"],
  MeyMasterTitle: MeyVanguardMasterTitle as unknown as MeyBrandComponents["MeyMasterTitle"],
};

/**
 * The MeyVanguard brand — the built-in `vanguard` tokens PLUS its own
 * implementation overrides. Here it swaps the default background for the
 * rally-born CSS stage.
 */
export const vanguard: MeyBrand = registerBrand({
  ...BUILTIN_BRANDS.vanguard,
  components: vanguardComponents,
});

/**
 * The MeyVanguard broad→specific mapping.
 *
 * Maps the broad `vanguard` brand (in @meygod/core) to its concrete
 * inspiration config: the fonts, ambient effects, and named directions.
 * Any vanguard app (the inspiration landing, the eventual PWA) reuses this.
 */
export const MEYVANGUARD_FONTS = {
  hero: [
    { key: "oswald", label: "Oswald", cssVar: "var(--font-load-oswald)" },
    { key: "anton", label: "Anton", cssVar: "var(--font-load-anton)" },
    { key: "archivo", label: "Archivo Black", cssVar: "var(--font-load-archivo)" },
    { key: "alfa", label: "Alfa Slab", cssVar: "var(--font-load-alfa)" },
    { key: "bebas", label: "Bebas Neue", cssVar: "var(--font-load-bebas)" },
    { key: "russo", label: "Russo One", cssVar: "var(--font-load-russo)" },
    { key: "unbounded", label: "Unbounded", cssVar: "var(--font-load-unbounded)" },
    { key: "bricolage", label: "Bricolage", cssVar: "var(--font-load-bricolage)" },
    { key: "fraunces", label: "Fraunces", cssVar: "var(--font-load-fraunces)" },
  ],
  heading: [
    { key: "unbounded", label: "Unbounded", cssVar: "var(--font-load-unbounded)" },
    { key: "fraunces", label: "Fraunces", cssVar: "var(--font-load-fraunces)" },
    { key: "anton", label: "Anton", cssVar: "var(--font-load-anton)" },
    { key: "oswald", label: "Oswald", cssVar: "var(--font-load-oswald)" },
    { key: "bricolage", label: "Bricolage", cssVar: "var(--font-load-bricolage)" },
    { key: "russo", label: "Russo One", cssVar: "var(--font-load-russo)" },
  ],
  body: [
    { key: "exo2", label: "Exo 2", cssVar: "var(--font-load-exo2)" },
    { key: "manrope", label: "Manrope", cssVar: "var(--font-load-manrope)" },
    { key: "inter", label: "Inter", cssVar: "var(--font-load-inter)" },
    { key: "outfit", label: "Outfit", cssVar: "var(--font-load-outfit)" },
  ],
  logo: [
    { key: "chakra", label: "Chakra Petch", cssVar: "var(--font-load-chakra)" },
    { key: "orbitron", label: "Orbitron", cssVar: "var(--font-load-orbitron)" },
    { key: "michroma", label: "Michroma", cssVar: "var(--font-load-michroma)" },
    { key: "syncopate", label: "Syncopate", cssVar: "var(--font-load-syncopate)" },
  ],
} as const;

export const MEYVANGUARD_EFFECTS = [
  { id: "march", label: "March Lines", hint: "rising crowd pinstripes" },
  { id: "sweep", label: "Searchlights", hint: "ground rally beams" },
  { id: "ticks", label: "Ballot Ticks", hint: "pink sparks + check marks" },
  { id: "spots", label: "Glow Pockets", hint: "pink mist drifts" },
  { id: "horizon", label: "Ember Dawn", hint: "struggle sunrise band" },
  { id: "assembly", label: "Assembly", hint: "people's hall silhouette" },
  { id: "pulse", label: "Drum Pulse", hint: "war-drum shockwaves" },
  { id: "crowd", label: "Crowd Mass", hint: "jostling rally floor" },
  { id: "flag", label: "Banner + Chant", hint: "rippling band + PA sweep" },
];

export const MEYVANGUARD_PRESETS = {
  HammerPink: {
    accent: "#ff0066",
    accent2: "#ff8ab5",
    effects: ["march", "sweep", "ticks", "assembly"],
  },
  StruggleNight: {
    accent: "#ff0066",
    accent2: "#fbe9ef",
    effects: ["sweep", "spots", "horizon"],
  },
  RallyRed: {
    accent: "#e11d48",
    accent2: "#ff8ab5",
    effects: ["march", "spots", "assembly", "horizon"],
  },
  Paper: {
    accent: "#ff0066",
    accent2: "#fbe9ef",
    effects: ["sweep", "ticks", "horizon"],
  },
};

/** The ready-made MeyVanguard inspiration config. */
export const MEYVANGUARD_CONFIG: MeyCustomizeConfig = {
  storageKey: "meyvanguard-theme-v1",
  defaultBrand: vanguard.name,
  fonts: {
    heading: [...MEYVANGUARD_FONTS.heading],
    body: [...MEYVANGUARD_FONTS.body],
    logo: [...MEYVANGUARD_FONTS.logo],
    hero: [...MEYVANGUARD_FONTS.hero],
  },
  effects: MEYVANGUARD_EFFECTS,
  presets: MEYVANGUARD_PRESETS,
  defaultPreset: "HammerPink",
  /* The canonical MeyVanguard setup. */
  defaults: {
    brand: "vanguard",
    preset: "HammerPink",
    accent: "#ff0066",
    accent2: "#ff8ab5",
    headingFont: "unbounded",
    bodyFont: "exo2",
    logoFont: "chakra",
    heroFont: "oswald",
    effects: ["march", "sweep", "ticks", "assembly", "crowd", "spots"],
    density: 66,
    speed: 0.7,
    opacity: 0.85,
    motion: "full",
    grain: true,
    logoGlow: 2,
  },
};
