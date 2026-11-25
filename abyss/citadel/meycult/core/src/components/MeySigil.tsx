import { cult as cultSigil } from "@meygod/core/sigils";

export interface MeySigilProps {
  size?: number;
}

/**
 * MeySigil — the static cult mark. Geometry is canonical in
 * `@meygod/core/sigils`; styling (accent fill, glow) is MeyCult.
 * Ported from the abyss obelisk vendor core.
 */
export default function MeySigil({ size = 24 }: MeySigilProps) {
  const s = size * 1.5;
  return (
    <svg
      width={s}
      viewBox={cultSigil.VIEW_BOX}
      style={{ filter: "drop-shadow(var(--glow))" }}
      role="img"
      aria-label="MeyCult sigil"
    >
      <g transform="translate(-341.95552,-53.816747)">
        <g
          transform="translate(15.212189,33.321951)"
          style={{ fill: "var(--color-accent)" }}
        >
          <path
            style={{ fill: "var(--color-accent)", fillOpacity: 1 }}
            d={cultSigil.SURROUND_D}
          />
        </g>
        <path
          style={{ fill: "#ffffff", fillOpacity: 1 }}
          d={cultSigil.EYE_D}
        />
        <circle
          cx={cultSigil.PUPIL.cx + 341.95552}
          cy={cultSigil.PUPIL.cy + 53.816747}
          r={cultSigil.PUPIL.r}
          style={{ fill: "var(--color-bg)" }}
        />
      </g>
    </svg>
  );
}
