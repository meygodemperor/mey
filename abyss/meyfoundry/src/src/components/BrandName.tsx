/**
 * BrandName — the ONE MeyFoundry wordmark. "Mey" in the Mey font, "Foundry"
 * in the Foundry font (both live-swappable via the Style Lab). Sizing stays
 * with the caller; this component owns only the canon colors.
 */
export default function BrandName({
  className = "",
  size = "text-5xl",
}: {
  className?: string;
  size?: string;
}) {
  return (
    <span className={`inline-flex items-baseline brand-breath ${className} ${size}`} style={{ textTransform: "none" }}>
      <span
        style={{
          fontFamily: "var(--font-logo)",
          fontWeight: 700,
          color: "#ffffff",
          textShadow: "0 0 24px rgba(255,255,255,0.35), 0 0 48px rgba(255,255,255,0.12)",
        }}
      >
        Mey
      </span>
      <span
        style={{
          fontFamily: "var(--font-foundry, var(--font-logo))",
          fontSize: "calc(1em * var(--foundry-scale, 1))",
          marginLeft: "var(--foundry-overlap, 0em)",
          letterSpacing: "var(--foundry-spacing, 0em)",
          fontWeight: 700,
          color: "var(--foundry-color, #cc00ff)",
          textShadow: "0 0 24px rgba(204,0,255,0.45), 0 0 48px rgba(204,0,255,0.18)",
        }}
      >
        Foundry
      </span>
    </span>
  );
}
