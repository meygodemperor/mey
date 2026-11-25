/**
 * Wordmark — the ONE MeyVanguard wordmark. "Mey" in the Mey font,
 * "Vanguard" in the vanguard font (both live-swappable via Customize).
 * Sizing stays with the caller (className); this owns only canon colors.
 */
const VANGUARD_GLOW = {
  hero: "0 0 24px rgba(255,0,102,0.5), 0 0 48px rgba(255,0,102,0.25)",
  logo: "0 0 8px rgba(255,0,102,0.5), 0 0 18px rgba(255,138,181,0.35)",
} as const;

export default function Wordmark({
  glow = "hero",
  className,
  style,
}: {
  glow?: keyof typeof VANGUARD_GLOW;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className={className} style={{ textTransform: "none", ...style }}>
      <span style={{ fontFamily: "var(--font-logo)", fontWeight: 700, color: "var(--color-text)" }}>
        Mey
      </span>
      <span
        style={{
          fontFamily: "var(--font-hero)",
          fontSize: "calc(1em * var(--hero-scale, 1.15))",
          marginLeft: "var(--hero-overlap, -0.06em)",
          letterSpacing: "var(--hero-spacing, -0.01em)",
          color: "var(--hero-color, var(--color-accent))",
          textShadow: VANGUARD_GLOW[glow],
        }}
      >
        Vanguard
      </span>
    </span>
  );
}
