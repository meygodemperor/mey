export default function MeyBrandName({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className={className} style={{ textTransform: "none", ...style }}>
      <span style={{
        fontFamily: "var(--font-logo)",
        fontWeight: 700,
        color: "var(--color-text)",
        textShadow: "0 0 40px rgba(255,255,255,0.35), 0 0 80px rgba(255,255,255,0.15), 0 0 120px rgba(255,255,255,0.08)",
      }}>Mey</span>
      <span style={{
        fontFamily: "var(--font-meygod, \"Ruthless Wreckin\", \"Chakra Petch\", sans-serif)",
        color: "var(--color-meygod, #ff0606)",
        textShadow: "0 0 40px rgba(255,6,6,0.5), 0 0 80px rgba(255,6,6,0.25), 0 0 120px rgba(255,6,6,0.12)",
      }}>GOD</span>
    </span>
  );
}
