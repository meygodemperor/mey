import { cult as cultSigil } from '@meyvoid/core/sigils'

/** Cult mark — geometry is canonical in @meyvoid/core/sigils, styling (accent fill, glow) is cult. */
export default function Sigil({ size = 24 }: { size?: number }) {
  const s = size * 1.5

  return (
    <svg
      width={s}
      viewBox={cultSigil.VIEW_BOX}
      style={{ filter: 'drop-shadow(var(--glow))' }}
    >
      <g transform="translate(-341.95552,-53.816747)">
        <g transform="translate(15.212189,33.321951)" style={{ fill: 'var(--color-accent)' }}>
          <path
            style={{ fill: 'var(--color-accent)', fillOpacity: 1 }}
            d={cultSigil.SURROUND_D}
          />
        </g>
        <path
          style={{ fill: '#ffffff', fillOpacity: 1 }}
          d={cultSigil.EYE_D}
        />
        <circle
          cx={cultSigil.PUPIL.cx + 341.95552}
          cy={cultSigil.PUPIL.cy + 53.816747}
          r={cultSigil.PUPIL.r}
          style={{ fill: 'var(--color-bg)' }}
        />
        {/* NOTE: PUPIL is in final viewBox coords (transforms baked); this
            circle lives inside the translated master group, so the group
            offset is added back. Fixes the off-canvas pupil. */}
      </g>
    </svg>
  )
}
