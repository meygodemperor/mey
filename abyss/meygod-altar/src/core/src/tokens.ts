/** Design tokens as TS constants. The CSS variables in `styles/theme.css` are
 * the source of truth for components; this module exposes the same values to
 * TS/Node contexts (tools, tests, canvas rendering). */

export const COLORS = {
  bg: "#0d0303",
  surface: "#1a0505",
  panel: "rgba(26, 5, 5, 0.55)",
  accent: "#ff0606",
  accent2: "#ff3939",
  text: "#ffe2e2",
  textMuted: "rgba(255, 226, 226, 0.55)",
  line: "rgba(255, 6, 6, 0.18)",
} as const;

/** The canonical glow presets (text + box). */
export const GLOW = {
  text: "0 0 20px rgba(255,6,6,0.5), 0 0 40px rgba(255,6,6,0.25)",
  box: "0 0 40px rgba(255,6,6,0.2)",
} as const;
