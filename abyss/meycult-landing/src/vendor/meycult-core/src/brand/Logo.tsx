import type { LinkComponent } from '@meyvoid/core'
import { BRAND } from '../brand'
import Sigil from './Sigil'

export default function Logo({
  size = 24,
  className,
  href = '/',
  tagline = BRAND.tagline,
  product,
  Link,
}: {
  size?: number
  className?: string
  href?: string
  tagline?: string
  /** Product lockup (e.g. <PyramidName/>) — replaces the tagline line when set. */
  product?: React.ReactNode
  /** Injectable link — host passes react-router Link (app) or next/link (web). Defaults to <a>. */
  Link?: LinkComponent
}) {
  const Cmp = (Link ?? 'a') as LinkComponent
  return (
    <Cmp href={href} className={`flex items-center gap-3 ${className || ''}`}>
      <Sigil size={size} />
      <div>
        <div
          className="text-lg font-bold tracking-wider leading-none"
          style={{ fontFamily: 'var(--font-logo)' }}
        >
          <span className="brand-mey">{BRAND.first}</span>
          <span className="brand-cult" style={{ textShadow: '0 0 12px rgba(255,255,255,0.5), 0 0 30px rgba(255,255,255,0.2)' }}>{BRAND.second}</span>
        </div>
        <div
          className="text-[10px] uppercase tracking-widest mt-0.5"
          style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-logo)' }}
        >
          {product ?? tagline}
        </div>
      </div>
    </Cmp>
  )
}
