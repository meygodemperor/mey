import { GLOW } from '../tokens'

export default function BrandName({ className }: { className?: string }) {
  return (
    <span className={className} style={{ fontFamily: 'var(--font-logo)', fontWeight: 700, textTransform: 'none' }}>
      <span className="brand-mey" style={{
        textShadow: GLOW.brandMey,
      }}>Mey</span>
      <span className="brand-cult" style={{
        textShadow: GLOW.brandCult,
      }}>Cult</span>
    </span>
  )
}
