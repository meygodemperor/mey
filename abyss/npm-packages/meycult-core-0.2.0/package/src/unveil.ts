/**
 * MeyCult Unveil constants — single source of truth for the countdown.
 * Target: Fri 25 Sept 2026, 20:00 SAST (Africa/Johannesburg, UTC+2, no DST).
 * Overridable via NEXT_PUBLIC_UNVEIL_DATE (ISO with offset) for previews.
 */

export const UNVEIL_TZ = 'Africa/Johannesburg'

export const UNVEIL_DEFAULT_ISO = '2026-09-25T20:00:00+02:00'

/** Live window after T-0 before flipping to replay/ended state. */
export const LIVE_WINDOW_MS = 3 * 3_600_000

function resolveLaunchAt(): number {
  const raw =
    typeof process !== 'undefined'
      ? process.env?.NEXT_PUBLIC_UNVEIL_DATE || process.env?.VITE_UNVEIL_DATE
      : undefined
  const t = Date.parse(raw || UNVEIL_DEFAULT_ISO)
  return Number.isFinite(t) ? t : Date.parse(UNVEIL_DEFAULT_ISO)
}

export const UNVEIL_AT = resolveLaunchAt()

export type UnveilPhase = 'countdown' | 'live' | 'ended'

export function unveilPhase(now: number = Date.now()): UnveilPhase {
  if (now < UNVEIL_AT) return 'countdown'
  if (now < UNVEIL_AT + LIVE_WINDOW_MS) return 'live'
  return 'ended'
}

/** "25 Sept 2026, 20:00 SAST" — always rendered in Unveil timezone (SAST). */
export function unveilDayLabel(at: number = UNVEIL_AT): string {
  return new Intl.DateTimeFormat('en-ZA', {
    timeZone: UNVEIL_TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(at))
}

/** Visitor-local rendering of the same instant. */
export function unveilLocalLabel(at: number = UNVEIL_AT): string {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(at))
}

// Pure time math lives in @meyvoid/core — re-exported here for compat.
export { diffParts, pad2, type CountdownParts } from '@meyvoid/core'
