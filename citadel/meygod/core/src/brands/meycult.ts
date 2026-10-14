import type { CSSProperties } from "react";
import type { MeyBrand } from "./types";

/**
 * MeyCult — neon-yellow illuminati. Gamified prediction market identity.
 * Sourced from the abyss obelisk / meycult-landing projects.
 */
export const meycult: MeyBrand = {
  name: "meycult",
  label: "MeyCult",
  blurb: "Neon yellow on warm black. Wager & join the oracle.",
  cssVars: {
    "--color-accent": "#ffe600",
    "--color-accent-2": "#ffb000",
    "--color-bg": "#141003",
    "--color-surface": "#1f1a05",
    "--color-surface-2": "#2a2208",
    "--color-panel": "rgba(31, 26, 5, 0.62)",
    "--color-text": "#fff9db",
    "--color-text-muted": "rgba(255, 249, 219, 0.55)",
    "--color-caption": "rgba(255, 249, 219, 0.4)",
    "--color-line": "rgba(255, 230, 0, 0.18)",
    "--color-premium-400": "#f0c040",
    "--font-heading": '"Rajdhani", sans-serif',
    "--font-body": '"Space Grotesk", sans-serif',
    "--font-mono": '"Space Mono", monospace',
    "--font-logo": '"Chakra Petch", sans-serif',
    "--font-cult": '"New Rocker", cursive',
    "--glow": "0 0 20px rgba(255, 230, 0, 0.3)",
  } as CSSProperties,
  nav: {
    bg: "linear-gradient(180deg, #241d06 0%, #181303 100%)",
    border: "1px solid rgba(255,230,0,0.28)",
    shadow: "inset 0 2px 20px rgba(0,0,0,0.5), 0 0 40px rgba(255,230,0,0.1)",
    hairline:
      "linear-gradient(90deg, transparent, rgba(255,230,0,0.5), rgba(255,176,0,0.5), transparent)",
    beamColor: "#ffe600",
  },
  background: {
    color: "#ffe600",
    glow: true,
    effects: ["rays", "embers", "clouds", "wind", "letterpress"],
  },
  inspiration: {
    pageBg: "#141003",
    cardBg: "rgba(31, 26, 5, 0.78)",
    cardBorder: "rgba(255, 230, 0, 0.3)",
    sectionAlt: "rgba(42, 34, 8, 0.4)",
    chipBg: "rgba(255, 230, 0, 0.12)",
    chipText: "#ffd633",
    heroGlow: "0 0 24px rgba(255,230,0,0.45), 0 0 48px rgba(255,230,0,0.22)",
    markGlow:
      "drop-shadow(0 0 18px rgba(255,230,0,0.5)) drop-shadow(0 0 64px rgba(255,230,0,0.28))",
  },
  presets: [
    { name: "Illuminati", accent: "#ffe600", accent2: "#ffb000", effects: ["rays", "embers", "clouds"] },
    { name: "Cathedral", accent: "#f0c040", accent2: "#ffe600", effects: ["embers", "letterpress"] },
    { name: "Oracle", accent: "#ffb000", accent2: "#ffe600", effects: ["rays", "wind", "caption"] },
  ],
};
