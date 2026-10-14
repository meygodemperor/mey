import type { CSSProperties } from "react";

export interface MeyWordmarkProps {
  glow?: "hero" | "logo" | "none";
  className?: string;
  style?: CSSProperties;
}

const MEYVANGUARD_GLOW = {
  hero: "0 0 24px rgba(255,0,102,0.5), 0 0 48px rgba(255,0,102,0.25)",
  logo: "0 0 8px rgba(255,0,102,0.5), 0 0 18px rgba(255,138,181,0.35)",
  none: "none",
} as const;

/**
 * MeyWordmark — the ONE MeyVanguard wordmark. "Mey" in the logo font, "Vanguard"
 * in the hero font (both live-swappable via the theme engine), so the mark reads
 * "MeyVanguard". Sizing stays with the caller; this owns only canon colors.
 */
export default function MeyWordmark({ glow = "hero", className, style }: MeyWordmarkProps) {
  return (
    <span className={className} style={{ textTransform: "none", ...style }}>
      <span style={{ fontFamily: "var(--font-logo)", fontWeight: 700, color: "var(--color-text)" }}>
        Mey
      </span>
      <span
        style={{
          fontFamily: "var(--font-hero, var(--font-heading))",
          fontSize: "calc(1em * var(--hero-scale, 1.15))",
          marginLeft: "var(--hero-overlap, -0.06em)",
          letterSpacing: "var(--hero-spacing, -0.01em)",
          color: "var(--hero-color, var(--color-accent))",
          textShadow: MEYVANGUARD_GLOW[glow],
        }}
      >
        Vanguard
      </span>
    </span>
  );
}
