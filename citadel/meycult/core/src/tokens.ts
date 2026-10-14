/**
 * MeyCult tokens — TS mirror of `styles/theme.css` `@theme` additions.
 * CSS wins on conflict. Ported from the abyss obelisk vendor core.
 */

export const COLORS = {
  bg: "#141003",
  surface: "#171402",
  panel: "rgba(26, 22, 3, 0.55)",
  accent: "#FFE600",
  accent2: "#FFF7A1",
  text: "#FFF9DB",
  textMuted: "rgba(255, 249, 219, 0.55)",
  line: "rgba(255, 230, 0, 0.18)",
  yes: "#FFE600",
  no: "#e04a4a",
  yesBg: "rgba(255, 230, 0, 0.21)",
  noBg: "rgba(224, 74, 74, 0.12)",
  success: "#FFE600",
  danger: "#e04a4a",
  warning: "#FF9D00",
  info: "#FFE600",
  premium400: "#FFB000",
  premium500: "#9C7500",
  premium600: "#6B4E00",
} as const;

export const GLOW = {
  text: "0 0 20px rgba(255, 230, 0, 0.18)",
  brandMey:
    "0 0 40px rgba(255,255,255,0.35), 0 0 80px rgba(255,255,255,0.15), 0 0 120px rgba(255,255,255,0.08)",
  brandCult:
    "0 0 40px rgba(255,230,0,0.35), 0 0 80px rgba(255,230,0,0.18), 0 0 120px rgba(255,230,0,0.08)",
} as const;

export const GRADIENTS = {
  launch: "linear-gradient(135deg, #FFE600 0%, #FFF7A1 100%)",
  launchBody: "linear-gradient(180deg, #141003 0%, #4A3D00 100%)",
} as const;

export const FONTS = {
  heading: "Rajdhani, sans-serif",
  body: '"Space Grotesk", sans-serif',
  mono: '"Space Mono", monospace',
  logo: '"Chakra Petch", sans-serif',
  cult: '"New Rocker", "Chakra Petch", sans-serif',
} as const;
