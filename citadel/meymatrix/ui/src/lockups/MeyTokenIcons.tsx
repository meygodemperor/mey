export interface MeyTokenIconProps {
  size?: number;
  basePath?: string;
  className?: string;
  icon?: boolean;
}

/**
 * MeyTokenIcons — Influence (free-to-earn) + Fate ($1-pegged) token marks.
 * Ported from the abyss obelisk, renamed to the `Mey` law. Raster images
 * are re-sourced by the host app under `basePath`.
 */
export function MeyInfluenceIcon({ size = 14, basePath = "/products", className }: MeyTokenIconProps) {
  return (
    <img
      src={`${basePath}/influence.png`}
      alt="MeyInfluence"
      width={size}
      height={size}
      className={className}
    />
  );
}

export function MeyFateIcon({ size = 14, basePath = "/products", className }: MeyTokenIconProps) {
  return (
    <img
      src={`${basePath}/fate.png`}
      alt="MeyFate"
      width={size}
      height={size}
      className={className}
    />
  );
}

export function MeyInfluenceText({ size = 13, icon = true, basePath }: MeyTokenIconProps) {
  return (
    <span
      className="inline-flex items-center gap-1"
      style={{ fontFamily: "var(--font-logo)", fontWeight: 700, fontSize: size }}
    >
      {icon && <MeyInfluenceIcon size={size} basePath={basePath} />}
      <span className="brand-mey">Mey</span>
      <span style={{ color: "var(--color-accent)" }}>Influence</span>
    </span>
  );
}

export function MeyFateText({ size = 13, icon = true, basePath }: MeyTokenIconProps) {
  return (
    <span
      className="inline-flex items-center gap-1"
      style={{ fontFamily: "var(--font-logo)", fontWeight: 700, fontSize: size }}
    >
      {icon && <MeyFateIcon size={size} basePath={basePath} />}
      <span className="brand-mey">Mey</span>
      <span style={{ color: "var(--color-accent)" }}>Fate</span>
    </span>
  );
}
