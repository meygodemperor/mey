'use client'

/** Full-page Unveil countdown (kiosk style, no nav). Sigil returns to /unveil. */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  BrandName,
  CultCountdown,
  CultEye,
  TabletPanel,
  unveilPhase,
  type UnveilPhase,
} from '@meycult/core'

const VIDEO_ID = process.env.NEXT_PUBLIC_YOUTUBE_VIDEO_ID || ''
const CHANNEL_ID = process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID || ''

function usePhase(): UnveilPhase {
  const [phase, setPhase] = useState<UnveilPhase>(() => unveilPhase())
  useEffect(() => {
    const id = setInterval(() => setPhase(unveilPhase()), 1000)
    const onVis = () => {
      if (!document.hidden) setPhase(unveilPhase())
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return phase
}

export default function CountdownClient() {
  const phase = usePhase()
  const [liveId, setLiveId] = useState<string>(VIDEO_ID)

  useEffect(() => {
    if (phase !== 'live' || VIDEO_ID) return
    let cancelled = false
    fetch('/api/youtube')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.isLive && d?.videoId) setLiveId(d.videoId)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [phase])

  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full max-w-3xl">
        <TabletPanel>
          <Link href="/unveil" aria-label="Back to the Unveil" data-testid="countdown-sigil" className="flex justify-center">
            <div className="w-[200px] sm:w-[260px]">
              <CultEye fluid />
            </div>
          </Link>

          <div className="mt-2 flex flex-col items-center leading-none">
            <span className="text-[64px] sm:text-[96px] font-bold tracking-wider">
              <BrandName />
            </span>
            <span className="brand-unveil unveil-glow mt-[-12px] sm:mt-[-19px] text-[56px] sm:text-[85px]">Unveil</span>
          </div>

          <div className="mt-10 w-full">
          {phase === 'countdown' && <CultCountdown />}
        {phase === 'live' && (
          <div data-testid="unveil-live">
            <p className="ui-num text-5xl tracking-widest text-accent">LIVE NOW</p>
            <p className="mt-2 text-sm text-text-muted">Stellenbosch · the veil lifts</p>
            {liveId ? (
              <div className="mx-auto mt-6 aspect-video w-full max-w-2xl overflow-hidden rounded-xl border border-line/30">
                <iframe
                  src={`https://www.youtube.com/embed/${liveId}?autoplay=1`}
                  title="MeyCult Unveil live stream"
                  className="h-full w-full"
                  allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <a
                className="mt-6 inline-block px-6 py-2.5 rounded-lg bg-accent text-bg font-bold text-sm uppercase tracking-wider"
                href={CHANNEL_ID ? `https://www.youtube.com/channel/${CHANNEL_ID}` : 'https://www.youtube.com'}
                target="_blank"
                rel="noreferrer"
              >
                Watch live on YouTube
              </a>
            )}
          </div>
        )}
        {phase === 'ended' && (
          <div data-testid="unveil-ended">
            <p className="ui-num text-5xl tracking-widest text-accent">UNVEILED</p>
            <p className="mt-2 text-sm text-text-muted">Enter the Cult.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                className="px-6 py-2.5 rounded-lg bg-accent text-bg font-bold text-sm uppercase tracking-wider"
                href="https://app.meycult.com"
              >
                Enter the app
              </a>
              <Link
                className="px-6 py-2.5 rounded-lg border border-line/40 text-sm uppercase tracking-wider text-text"
                href="/unveil"
              >
                The Unveil
              </Link>
            </div>
          </div>
        )}
          </div>
        </TabletPanel>
      </div>
    </div>
  )
}
