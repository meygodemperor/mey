/** Generic design tokens. Brand-specific values live in brand repos, not here. */
export const COLORS = {
  bg: "#0a0a0f",
  surface: "#12121a",
  text: "#f5f3ee",
  muted: "#a1a1aa",
  line: "rgba(255,255,255,0.08)",
} as const;

export const GLOW = {
  soft: "0 0 24px rgba(255,255,255,0.08)",
  medium: "0 0 48px rgba(255,255,255,0.14)",
} as const;

export const FONTS = {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
} as const;
