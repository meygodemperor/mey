import Link from 'next/link'
import { Sigil } from '@meycult/core'

export default function MobileNavbar() {
  return (
    <div className="sm:hidden fixed z-50 top-3 w-[calc(100vw-1rem)] left-2 min-w-0">
      <div
        className="flex items-center justify-between rounded-2xl px-3 py-2.5 w-full"
        style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(24px) saturate(160%)',
          WebkitBackdropFilter: 'blur(24px) saturate(160%)',
          border: '1px solid rgba(255,230,0,0.12)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.06), 0 0 40px rgba(255,230,0,0.12)',
        }}
      >
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          <Sigil size={18} />
          <div className="leading-none">
            <div className="text-sm font-bold tracking-wider" style={{ fontFamily: 'var(--font-logo)' }}>
              <span className="brand-mey">Mey</span>
              <span className="brand-cult" style={{ textShadow: '0 0 10px rgba(255,255,255,0.3)' }}>Cult</span>
            </div>
            <div className="text-[8px] uppercase tracking-widest text-text-muted" style={{ fontFamily: 'var(--font-logo)' }}>Wager &amp; Join</div>
          </div>
        </Link>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Link href="/unveil" className="whitespace-nowrap" style={{ textTransform: 'none' }}>
            <span style={{ fontFamily: 'var(--font-logo)', fontWeight: 700 }} className="text-[10px]">
              <span className="brand-mey">Mey</span>
              <span className="brand-cult">Cult</span>
            </span>{' '}
            <span className="brand-unveil text-[10px]">Unveil</span>
          </Link>
          <a href="https://shop.meycult.com" className="text-[10px] font-medium uppercase tracking-wider text-text-muted hover:text-text whitespace-nowrap">
            <span style={{ fontFamily: 'var(--font-logo)', fontWeight: 700, textTransform: 'none' }}>
              <span className="brand-mey">Mey</span>
              <span className="brand-cult">Cult</span>
            </span>{' '}SHOP
          </a>

          <span className="inline-block rounded-lg p-[2px]" style={{ background: 'linear-gradient(135deg, #FFE600, #FFF7A1)' }}>
            <a
              href="https://app.meycult.com"
              className="block px-2.5 py-1.5 rounded-[6px] font-bold text-[9px] uppercase tracking-wider"
              style={{ background: 'linear-gradient(135deg, #0B0A02, #4A3D00)', color: '#ffffff' }}>
              Enter
            </a>
          </span>
        </div>
      </div>
    </div>
  )
}
