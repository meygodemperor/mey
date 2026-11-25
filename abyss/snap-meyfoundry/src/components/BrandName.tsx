export default function BrandName({
  className = "",
  size = "text-5xl",
}: {
  className?: string;
  size?: string;
}) {
  return (
    <span className={`inline-flex items-baseline gap-[1px] brand-breath ${className} ${size}`} style={{ textTransform: "none" }}>
      <span
        style={{
          fontFamily: "var(--font-god)",
          fontWeight: 700,
          color: "#ffffff",
          textShadow: "0 0 24px rgba(255,255,255,0.35), 0 0 48px rgba(255,255,255,0.12)",
        }}
      >
        Mey
      </span>
      <span
        className="rainbow-text"
        style={{
          fontFamily: "var(--font-god)",
          fontWeight: 700,
        }}
      >
        Foundry
      </span>
    </span>
  );
}
