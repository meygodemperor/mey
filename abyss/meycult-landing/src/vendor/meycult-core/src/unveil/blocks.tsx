'use client'

/**
 * Unveil page blocks — MeyGod festival anatomy in cult tokens:
 * hero (eye + countdown), where/when (map), cards, hype+QR, notify.
 */
import type { ReactNode } from 'react'
import { MeyQR } from '@meyvoid/core/qr'
import CultEye from '../brand/CultEye'
import { CultCountdown } from '../components/CultCountdown'
import { UNVEIL_AT, unveilDayLabel, unveilLocalLabel } from '../unveil'

export interface UnveilHeroSizes {
  /** px overrides for live tuning — undefined keeps the class defaults */
  mey?: number
  unveil?: number
  gap?: number
}

export interface UnveilHeroRoutes {
  countdown?: string
  crowdfunding?: string
}

export function UnveilHero({
  sizes,
  routes,
}: {
  sizes?: UnveilHeroSizes
  /** Composition — hosts override when paths differ. Defaults are the web routes. */
  routes?: UnveilHeroRoutes
}) {
  const countdownHref = routes?.countdown ?? '/unveil/countdown'
  const crowdfundingHref = routes?.crowdfunding ?? '/#crowdfunding'
  return (
    <section className="section section--hero">
      <a href={countdownHref} aria-label="Open the full-page countdown" data-testid="unveil-sigil">
        <div className="w-[200px] sm:w-[280px]">
          <CultEye fluid />
        </div>
      </a>

      <div className="mt-2 flex flex-col items-center leading-none">
        <span
          className="text-[64px] sm:text-[96px] font-bold tracking-wider"
          style={sizes?.mey !== undefined ? { fontSize: sizes.mey } : undefined}
        >
          <span className="brand-mey">Mey</span>
          <span className="brand-cult">Cult</span>
        </span>
        <span
          className="brand-unveil unveil-glow mt-[-12px] sm:mt-[-19px] text-[56px] sm:text-[85px]"
          style={{
            ...(sizes?.unveil !== undefined ? { fontSize: sizes.unveil } : undefined),
            ...(sizes?.gap !== undefined ? { marginTop: sizes.gap } : undefined),
          }}
        >Unveil</span>
      </div>
      <p className="mt-3 text-sm text-text-muted tracking-wide">
        {unveilDayLabel(UNVEIL_AT)} SAST · Stellenbosch
      </p>
      <p className="text-xs text-text-muted" suppressHydrationWarning>{unveilLocalLabel(UNVEIL_AT)} your time</p>

      <div className="mt-8 w-full max-w-2xl">
        <CultCountdown />
      </div>
      <p className="mt-3 text-xs text-text-muted">Touch the sigil for the full-page countdown.</p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a
          className="px-6 py-2.5 rounded-lg bg-accent text-bg font-bold text-sm uppercase tracking-wider"
          href={crowdfundingHref}
        >
          Notify me
        </a>
        <a
          className="px-6 py-2.5 rounded-lg border border-line/40 text-sm uppercase tracking-wider text-text"
          href={countdownHref}
        >
          Full countdown
        </a>
      </div>
    </section>
  )
}

export interface WhereWhenProps {
  venue?: string
  city?: string
  mapsUrl?: string
  footnote?: string
  map?: { src: string; alt: string }
}

export function WhereWhen({
  venue = 'Venue TBA — Stellenbosch',
  city = 'Stellenbosch, Western Cape',
  mapsUrl,
  footnote = 'Doors 19:30. Free to attend. Bring a friend; leave as Cult.',
  map,
}: WhereWhenProps) {
  const href =
    mapsUrl ?? 'https://www.google.com/maps/search/?api=1&query=-33.9347,18.8607'
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-8 sm:gap-12 items-center">
      <div className="justify-self-start w-full">
        {map ? (
          <a href={href} target="_blank" rel="noreferrer" className="block w-full group">
            <div
              className="w-full aspect-[2/1] overflow-hidden rounded-xl transition-transform duration-300 group-hover:scale-[1.02]"
              style={{ border: '1px solid var(--color-line)', boxShadow: '0 0 40px rgba(255,230,0,0.12)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={map.src} alt={map.alt} className="w-full h-full object-cover" />
            </div>
            <p className="mt-2 text-[10px] uppercase tracking-[0.25em] text-text-muted/60 text-center">
              © OpenStreetMap contributors
            </p>
          </a>
        ) : (
          <div
            className="w-full aspect-[2/1] rounded-xl flex items-center justify-center"
            style={{ border: '1px solid var(--color-line)', background: 'rgba(0,0,0,0.3)' }}
          >
            <div className="w-[64px]">
              <CultEye fluid />
            </div>
          </div>
        )}
      </div>
      <div className="text-center sm:text-right sm:border-l sm:border-dashed sm:pl-12 justify-self-end w-full border-line">
        <h2 className="section-title" style={{ fontSize: '1.875rem', letterSpacing: '0.08em' }}>
          Where and When
        </h2>
        <div className="mt-4 text-sm sm:text-base tracking-[0.2em] text-accent" style={{ fontFamily: 'var(--font-heading)' }}>
          {unveilDayLabel(UNVEIL_AT).toUpperCase()}
        </div>
        <div className="mt-1 text-base sm:text-lg text-text font-medium">{venue}</div>
        <div className="text-sm text-text-muted">{city}</div>
        <div className="mt-4 text-[10px] uppercase tracking-[0.35em] text-text-muted">The Hour</div>
        <div className="mt-0.5 text-4xl sm:text-5xl font-bold leading-none text-text" style={{ fontFamily: 'var(--font-heading)' }}>
          20:00
        </div>
        {footnote && <p className="mt-4 text-xs sm:text-sm text-text-muted italic leading-relaxed">{footnote}</p>}
      </div>
    </div>
  )
}

export interface UnveilCard {
  title: ReactNode
  body: string
}

export function CardGrid({ cards, cols = 3 }: { cards: UnveilCard[]; cols?: 2 | 3 }) {
  const colCls = cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
  return (
    <div className={`grid grid-cols-1 ${colCls} gap-3 max-w-3xl mx-auto`}>
      {cards.map((c, i) => (
        <div key={i} className="landing-card p-4 text-center">
          <h3 className="text-sm font-bold text-text uppercase tracking-wider" style={{ fontFamily: 'var(--font-heading)' }}>
            {c.title}
          </h3>
          <p className="text-[11px] text-text-muted mt-1 leading-relaxed">{c.body}</p>
        </div>
      ))}
    </div>
  )
}

export interface HypeRowRoutes {
  crowdfunding?: string
  whitepaper?: string
}

export function HypeRow({ qrUrl, routes }: { qrUrl: string; routes?: HypeRowRoutes }) {
  const crowdfundingHref = routes?.crowdfunding ?? '/#crowdfunding'
  const whitepaperHref = routes?.whitepaper ?? '/whitepaper'
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-8 items-center max-w-3xl mx-auto">
      <div>
        <h2 className="section-title">What is the Unveil?</h2>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed">
          The first <span className="text-text font-semibold">playable prophecy market</span>. Not
          watching — <span className="text-text font-semibold">playing</span>. Quests seeded hourly,
          dual tokens, heroes that level as you wager. On stage in Stellenbosch, live on YouTube —
          then in your pocket.
        </p>
        <p className="text-text-muted text-xs sm:text-sm leading-relaxed mt-3">
          Free to play. Real USDC cash-out. Sweepstakes-legal.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a className="px-6 py-2.5 rounded-lg bg-accent text-bg font-bold text-sm uppercase tracking-wider" href={crowdfundingHref}>
            Get notified
          </a>
          <a className="px-6 py-2.5 rounded-lg border border-line/40 text-sm uppercase tracking-wider text-text" href={whitepaperHref}>
            Read the whitepaper
          </a>
        </div>
      </div>
      <div className="justify-self-center w-[180px]">
        <MeyQR
          url={qrUrl}
          brand="cult"
          fg="#ffffff"
          accent="#FFE600"
          bg={null}
          plaque="none"
          style="styled"
          size={180}
          label="QR code — MeyCult Unveil"
        />
        <p className="mt-2 text-[10px] uppercase tracking-[0.25em] text-text-muted/60 text-center">
          Pierce the veil
        </p>
      </div>
    </div>
  )
}

export function NotifyPanel({ crowdfundingHref = '/#crowdfunding' }: { crowdfundingHref?: string }) {
  return (
    <div className="landing-card p-8 max-w-lg mx-auto text-center">
      <p className="text-accent font-bold text-lg mb-2">Be there at 20:00.</p>
      <p className="text-sm text-text-muted mb-6">
        One email when the veil lifts. No spam. No password.
      </p>
      <a
        className="inline-block px-6 py-2.5 rounded-lg bg-accent text-bg font-bold text-sm uppercase tracking-wider"
        href={crowdfundingHref}
      >
        Join the list
      </a>
    </div>
  )
}
