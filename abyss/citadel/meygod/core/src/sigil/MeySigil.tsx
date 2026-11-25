import { SIGIL_TRIANGLE_D, SIGIL_EYE_D, SIGIL_PUPIL_D } from "./paths";

export default function MeySigil({ size = 24 }: { size?: number }) {
  const s = size * 1.5;
  const h = s * (236.836266 / 200.56923);
  return (
    <svg width={s} height={h} viewBox="0 0 200.56923 236.836266" className="block shrink-0" style={{ overflow: "visible", filter: "drop-shadow(var(--glow))" }}>
      <g transform="translate(-341.95552,-53.816747)">
        <g transform="translate(15.212189,33.321951)" style={{ fill: "var(--color-accent)", fillOpacity: 1 }}>
          <path
            style={{ fill: "var(--color-accent)", fillOpacity: 1 }}
            d={SIGIL_TRIANGLE_D}
          />
        </g>
        <g transform="matrix(1,0,0,-1,15.212195,311.16649)" style={{ fill: "var(--color-accent)", fillOpacity: 1 }}>
          <path
            style={{ fill: "var(--color-accent)", fillOpacity: 1 }}
            d={SIGIL_TRIANGLE_D}
          />
        </g>
        <path
          style={{ fill: "#ffffff", fillOpacity: 1 }}
          d={SIGIL_EYE_D}
        />
        <path
          style={{ fill: "var(--color-bg)" }}
          d={SIGIL_PUPIL_D}
        />
      </g>
    </svg>
  );
}
