import type { CSSProperties } from "react";
import type { MeyBrand } from "./types";

/**
 * MeyVanguard — struggle-pink brutalism. Rally poster / protest aesthetic.
 * Sourced from the abyss meyvanguard manifesto lab.
 */
export const vanguard: MeyBrand = {
  name: "vanguard",
  label: "MeyVanguard",
  blurb: "Struggle-pink brutalism. Building the Awakening.",
  cssVars: {
    "--color-accent": "#ff0066",
    "--color-accent-2": "#ff8ab5",
    "--color-primary": "#ff0066",
    "--color-bg": "#140309",
    "--color-void": "#140309",
    "--color-surface": "#22060f",
    "--color-surface-2": "#2c0a16",
    "--color-spotlight": "#3d0f1f",
    "--color-panel": "rgba(34, 6, 15, 0.62)",
    "--color-text": "#fbe9ef",
    "--color-text-muted": "#d9a7b8",
    "--color-caption": "#a06a7d",
    "--color-line": "#3f1424",
    "--color-line-soft": "#55203a",
    "--color-blush": "#ff8ab5",
    "--color-paper": "#fbe9ef",
    "--font-heading": '"Unbounded", sans-serif',
    "--font-body": '"Exo 2", sans-serif',
    "--font-mono": '"IBM Plex Mono", monospace',
    "--font-logo": '"Chakra Petch", sans-serif',
    "--font-hero": '"Oswald", sans-serif',
    "--font-god": '"Oswald", sans-serif',
    "--glow": "0 0 20px rgba(255, 0, 102, 0.35)",
  } as CSSProperties,
  nav: {
    bg: "linear-gradient(180deg, #2c0a16 0%, #1c0510 100%)",
    border: "1px solid #55203a",
    shadow: "inset 0 2px 20px rgba(0,0,0,0.5), 0 0 40px rgba(255,0,102,0.12)",
    hairline:
      "linear-gradient(90deg, transparent, rgba(255,0,102,0.5), rgba(255,138,181,0.5), transparent)",
    beamColor: "#ff0066",
  },
  background: {
    color: "#ff0066",
    glow: true,
    effects: ["march", "sweep", "ticks", "crowd", "horizon", "spots", "flag"],
  },
  inspiration: {
    pageBg: "#140309",
    cardBg: "rgba(34, 6, 15, 0.78)",
    cardBorder: "rgba(255, 0, 102, 0.32)",
    sectionAlt: "rgba(44, 10, 22, 0.4)",
    chipBg: "rgba(255, 0, 102, 0.14)",
    chipText: "#ff8ab5",
    heroGlow: "0 0 24px rgba(255,0,102,0.5), 0 0 48px rgba(255,0,102,0.25)",
    markGlow:
      "drop-shadow(0 0 18px rgba(255,0,102,0.55)) drop-shadow(0 0 64px rgba(255,0,102,0.35))",
  },
  presets: [
    { name: "HammerPink", accent: "#ff0066", accent2: "#ff8ab5", effects: ["march", "sweep", "ticks", "assembly"] },
    { name: "StruggleNight", accent: "#ff0066", accent2: "#fbe9ef", effects: ["sweep", "spots", "horizon"] },
    { name: "RallyRed", accent: "#e11d48", accent2: "#ff8ab5", effects: ["march", "spots", "assembly", "horizon"] },
    { name: "PaperMuster", accent: "#ff0066", accent2: "#fbe9ef", effects: ["sweep", "ticks", "horizon"] },
  ],
};
