import type { CSSProperties } from "react";
import type { MeyBrand } from "./types";

/**
 * MeyFoundry — violet maker-lab. Neon-rainbow foundry / workshop identity.
 * Sourced from the abyss meyfoundry project.
 */
export const meyfoundry: MeyBrand = {
  name: "meyfoundry",
  label: "MeyFoundry",
  blurb: "Violet blueprint grid. Ons kan enigiets print.",
  cssVars: {
    "--color-accent": "#cc00ff",
    "--color-accent-2": "#ff2d92",
    "--color-bg": "#0a0a0f",
    "--color-surface": "#14081f",
    "--color-surface-2": "#1b0d2a",
    "--color-panel": "rgba(20, 8, 31, 0.62)",
    "--color-text": "#f5f3ee",
    "--color-text-muted": "rgba(245, 243, 238, 0.55)",
    "--color-caption": "rgba(245, 243, 238, 0.4)",
    "--color-line": "rgba(204, 0, 255, 0.18)",
    "--font-heading": '"Rajdhani", sans-serif',
    "--font-body": '"Space Grotesk", sans-serif',
    "--font-mono": '"Space Mono", monospace',
    "--font-logo": '"Chakra Petch", sans-serif',
    "--font-god": '"Righteous", sans-serif',
    "--glow": "0 0 20px rgba(204, 0, 255, 0.3)",
  } as CSSProperties,
  nav: {
    bg: "linear-gradient(180deg, #1b0d2a 0%, #100719 100%)",
    border: "1px solid rgba(204,0,255,0.28)",
    shadow: "inset 0 2px 20px rgba(0,0,0,0.5), 0 0 40px rgba(204,0,255,0.1)",
    hairline:
      "linear-gradient(90deg, transparent, rgba(204,0,255,0.5), rgba(255,45,146,0.5), transparent)",
    beamColor: "#cc00ff",
  },
  background: {
    color: "#cc00ff",
    glow: true,
    effects: ["rays", "speedlines", "sparkle", "clouds"],
  },
  inspiration: {
    pageBg: "#0a0a0f",
    cardBg: "rgba(20, 8, 31, 0.78)",
    cardBorder: "rgba(204, 0, 255, 0.3)",
    sectionAlt: "rgba(27, 13, 42, 0.4)",
    chipBg: "rgba(204, 0, 255, 0.12)",
    chipText: "#e066ff",
    heroGlow: "0 0 24px rgba(204,0,255,0.45), 0 0 48px rgba(255,45,146,0.25)",
    markGlow:
      "drop-shadow(0 0 18px rgba(204,0,255,0.5)) drop-shadow(0 0 64px rgba(255,45,146,0.3))",
  },
  presets: [
    { name: "Lodge", accent: "#cc00ff", accent2: "#ff2d92", effects: ["rays", "sparkle"] },
    { name: "Neon", accent: "#5ac8fa", accent2: "#ff2d92", effects: ["speedlines", "clouds"] },
    { name: "Ghost", accent: "#8a7fff", accent2: "#cc00ff", effects: ["rays"] },
  ],
};
