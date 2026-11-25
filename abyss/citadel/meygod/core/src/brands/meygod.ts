import type { CSSProperties } from "react";
import type { MeyBrand } from "./types";

export const meygod: MeyBrand = {
  name: "meygod",
  label: "MeyGod",
  blurb: "The religion of superheroes. Porcelain void, blood-red fire, comic scripture.",
  cssVars: {
    "--color-accent": "#ff0606",
    "--color-accent-2": "#ff3939",
    "--color-primary": "#ff0606",
    "--color-bg": "#faf8f6",
    "--color-surface": "#ffffff",
    "--color-surface-2": "#f3edea",
    "--color-panel": "rgba(255, 255, 255, 0.78)",
    "--color-text": "#1a0b0b",
    "--color-text-muted": "#6f5a58",
    "--color-caption": "#9a8583",
    "--color-line": "#e8d5d0",
    "--color-line-soft": "#f0e2de",
    "--font-heading": '"Oswald", system-ui, sans-serif',
    "--font-body": '"Figtree", system-ui, sans-serif',
    "--font-mono": '"IBM Plex Mono", ui-monospace, monospace',
    "--font-logo": '"Chakra Petch", system-ui, sans-serif',
    "--font-god": '"Ruthless Wreckin", sans-serif',
    "--glow": "0 0 20px rgba(255, 6, 6, 0.25)",
  } as CSSProperties,
  nav: {
    bg: "rgba(255, 255, 255, 0.92)",
    border: "2px solid #1a0b0b",
    shadow: "4px 4px 0 #1a0b0b",
    hairline:
      "linear-gradient(90deg, transparent, rgba(255,6,6,0.4), rgba(255,57,57,0.5), transparent)",
    beamColor: "#ff0606",
  },
  background: {
    color: "#ff0606",
    glow: false,
    effects: ["rays", "speedlines", "embers", "clouds", "caption", "wind"],
    strategy: "css",
  },
  inspiration: {
    pageBg: "#faf8f6",
    colorScheme: "light",
    cardBg: "#ffffff",
    cardBorder: "#1a0b0b",
    sectionAlt: "#f3edea",
    chipBg: "#ffffff",
    chipText: "#6f5a58",
    heroGlow: "0 0 20px rgba(255,6,6,0.35)",
    markGlow:
      "drop-shadow(0 0 18px rgba(255,6,6,0.35)) drop-shadow(0 0 64px rgba(255,6,6,0.18))",
  },
  /* The sticker skin — the "Religion of Superheroes" die-cut eye. Every
   * MeyEye in the MeyGod tree wears it by default; other enterprises don't. */
  eye: { sticker: true },
  /* The pruning contract: the stage shell loads ONLY these fonts and renders
   * ONLY these effects. Apps wire the vars into next/font under these names. */
  stage: {
    fonts: {
      heading: "var(--font-load-oswald)",
      body: "var(--font-load-figtree)",
      mono: "var(--font-load-ibmplex)",
      logo: "var(--font-load-chakra)",
      hero: '"Ruthless Wreckin", sans-serif',
    },
    effects: ["rays", "speedlines", "embers", "clouds", "caption", "wind"],
    density: 66,
    speed: 0.6,
    opacity: 0.8,
  },
  presets: [
    { name: "Bloodmoon", accent: "#ff0606", accent2: "#ff3939", effects: ["rays", "speedlines", "embers", "wind", "clouds"] },
    { name: "Ember", accent: "#c1121f", accent2: "#ff8a8a", effects: ["wind", "embers", "speedlines"] },
    { name: "Rose", accent: "#e63946", accent2: "#ffb3c1", effects: ["caption", "clouds", "benday"] },
  ],
};
