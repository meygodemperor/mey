import type { MeyCustomizeConfig } from "@meymatrix/ui/customize";

/** KlipperKiller font catalog — keys index the faces loaded in layout.tsx. */
export const KLIPPERKILLER_FONTS = {
  heading: [{ key: "anton", label: "Anton", cssVar: "var(--font-load-anton)" }],
  body: [{ key: "inter", label: "Inter", cssVar: "var(--font-load-inter)" }],
  logo: [{ key: "chakra", label: "Chakra Petch", cssVar: "var(--font-load-chakra)" }],
  hero: [
    { key: "anton", label: "Anton", cssVar: "var(--font-load-anton)" },
    { key: "maname", label: "Maname", cssVar: "var(--font-load-maname)" },
  ],
};

export const KLIPPERKILLER_EFFECTS = [
  { id: "rays", label: "Action rays", hint: "Slow rotating starburst behind the stage" },
  { id: "halftone", label: "Halftone", hint: "Ben-Day dot screen over the stage" },
  { id: "glow", label: "Neon glow", hint: "Purple / red ambience bleeding from the corners" },
  { id: "grain", label: "Ink grain", hint: "Fine newsprint grain" },
  { id: "still", label: "Still air", hint: "No ambient effects" },
];

export const KLIPPERKILLER_PRESETS: Record<
  string,
  { accent?: string; accent2?: string; effects?: string[] }
> = {
  Rays: {
    accent: "#6610f2",
    accent2: "#FF2D4B",
    effects: ["rays", "glow", "halftone", "grain"],
  },
};

export const KLIPPERKILLER_CONFIG: MeyCustomizeConfig = {
  storageKey: "klipperkiller-theme-v3",
  defaultElement: "style",
  fonts: KLIPPERKILLER_FONTS,
  effects: KLIPPERKILLER_EFFECTS,
  presets: KLIPPERKILLER_PRESETS,
  defaultPreset: "Rays",
  defaults: {
    element: "style",
    preset: "Rays",
    accent: "#6610f2",
    accent2: "#FF2D4B",
    headingFont: "anton",
    bodyFont: "inter",
    logoFont: "chakra",
    heroFont: "anton",
    effects: ["rays", "glow", "halftone", "grain"],
    density: 66,
    speed: 0.7,
    opacity: 0.85,
    motion: "full",
    grain: true,
    logoGlow: 2,
  },
};
