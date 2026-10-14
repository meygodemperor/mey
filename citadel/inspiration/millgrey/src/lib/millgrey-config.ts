import type { CSSProperties } from "react";
import {
  registerBrand,
  BUILTIN_BRANDS,
  type MeyCustomizeConfig,
  type MeyBrand,
} from "@meygod/core";

/**
 * MillGrey Woodworks — standalone inspiration config.
 *
 * Local exception to the two-tier rule: this friend's brand has no
 * `millgrey/core` package, so the "millgrey" brand is registered here in
 * the module every consumer imports (never a side-effect-only file).
 * Monochrome: bone/stone on warm charcoal. No sigils, no glyphs, no neon.
 */

const MILLGREY_CSS_VARS = {
  "--color-accent": "#f5f2ec",
  "--color-accent-2": "#a8a29e",
  "--color-primary": "#f5f2ec",
  "--color-bg": "#121110",
  "--color-void": "#121110",
  "--color-surface": "#1c1a18",
  "--color-surface-2": "#292524",
  "--color-spotlight": "#3a3532",
  "--color-panel": "rgba(28, 26, 24, 0.72)",
  "--color-text": "#ece7df",
  "--color-text-muted": "#b8b0a6",
  "--color-caption": "#847c74",
  "--color-line": "#33302c",
  "--color-line-soft": "#292524",
  "--color-blush": "#d6d0c6",
  "--color-paper": "#ece7df",
  "--glow": "0 0 20px rgba(245, 242, 236, 0.14)",
  "--font-heading": '"Oswald", system-ui, sans-serif',
  "--font-body": '"Inter", system-ui, sans-serif',
  "--font-mono": '"IBM Plex Mono", ui-monospace, monospace',
  "--font-logo": '"Chakra Petch", system-ui, sans-serif',
  "--font-hero": '"Bebas Neue", "Oswald", sans-serif',
  "--font-god": '"Bebas Neue", sans-serif',
} as CSSProperties;

export const millgrey: MeyBrand = registerBrand({
  ...BUILTIN_BRANDS.meygod,
  name: "millgrey",
  label: "MillGrey",
  blurb: "Monochrome workshop — bone on charcoal.",
  cssVars: MILLGREY_CSS_VARS,
  nav: {
    bg: "#1c1a18",
    border: "1px solid #33302c",
    shadow: "0 8px 32px rgba(0,0,0,0.45)",
    hairline: "linear-gradient(90deg, transparent, rgba(245,242,236,0.35), rgba(168,162,158,0.35), transparent)",
    beamColor: "#f5f2ec",
  },
  background: {
    color: "#f5f2ec",
    glow: false,
    effects: ["grain"],
    strategy: "css",
  },
  inspiration: {
    pageBg: "#121110",
    colorScheme: "dark",
    cardBg: "rgba(28, 26, 24, 0.82)",
    cardBorder: "rgba(245, 242, 236, 0.16)",
    sectionAlt: "rgba(41, 37, 36, 0.45)",
    chipBg: "rgba(245, 242, 236, 0.08)",
    chipText: "#d6d0c6",
    heroGlow: "0 0 24px rgba(245,242,236,0.18), 0 0 64px rgba(245,242,236,0.08)",
    markGlow: "drop-shadow(0 0 14px rgba(245,242,236,0.25))",
  },
});

export const MILLGREY_FONTS = {
  heading: [
    { key: "oswald", label: "Oswald", cssVar: "var(--font-load-oswald)" },
    { key: "bebas", label: "Bebas Neue", cssVar: "var(--font-load-bebas)" },
  ],
  body: [{ key: "inter", label: "Inter", cssVar: "var(--font-load-inter)" }],
  logo: [{ key: "chakra", label: "Chakra Petch", cssVar: "var(--font-load-chakra)" }],
  hero: [
    { key: "bebas", label: "Bebas Neue", cssVar: "var(--font-load-bebas)" },
    { key: "oswald", label: "Oswald", cssVar: "var(--font-load-oswald)" },
  ],
};

export const MILLGREY_EFFECTS = [
  { id: "grain", label: "Sawdust grain", hint: "Subtle film grain over the page" },
  { id: "lamplight", label: "Lamplight", hint: "Soft top-down workshop glow" },
  { id: "woodgrain", label: "Woodgrain", hint: "Vertical timber grain lines" },
  { id: "dust", label: "Dust motes", hint: "Slow-drifting particles in the light" },
  { id: "vignette", label: "Vignette", hint: "Darkened page edges" },
  { id: "still", label: "Still air", hint: "No ambient effects" },
];

export const MILLGREY_PRESETS: Record<string, { accent?: string; accent2?: string; effects?: string[] }> = {
  Workbench: { accent: "#f5f2ec", accent2: "#a8a29e", effects: ["dust", "lamplight", "woodgrain", "grain"] },
  Charcoal: { accent: "#e7e5e4", accent2: "#78716c", effects: ["grain", "woodgrain", "vignette"] },
  Paper: { accent: "#1c1917", accent2: "#57534e", effects: ["still"] },
};

export const MILLGREY_CONFIG: MeyCustomizeConfig = {
  storageKey: "millgrey-theme-v1",
  defaultBrand: millgrey.name,
  fonts: MILLGREY_FONTS,
  effects: MILLGREY_EFFECTS,
  presets: MILLGREY_PRESETS,
  defaultPreset: "Workbench",
  defaults: {
    brand: "millgrey",
    preset: "Workbench",
    accent: "#f5f2ec",
    accent2: "#a8a29e",
    headingFont: "oswald",
    bodyFont: "inter",
    logoFont: "chakra",
    heroFont: "bebas",
    effects: ["dust", "lamplight", "woodgrain", "grain"],
    density: 40,
    speed: 0.5,
    opacity: 0.6,
    motion: "full",
    grain: true,
    logoGlow: 0,
  },
};
