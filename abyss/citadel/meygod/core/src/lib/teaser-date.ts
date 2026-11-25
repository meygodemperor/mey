/**
 * Teaser & countdown time math — pure, zero brand logic, zero React.
 *
 * Single source of truth for a teaser's launch instant and the DD:HH:MM:SS
 * math every `MeyTeaserCountdown` ticks with. Each event supplies its own
 * fallback ISO + env override; nothing here hardcodes a date.
 */

export interface TeaserParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

/** Whole time units between `target` and `now` (both ms epochs). */
export function diffParts(target: number, now: number = Date.now()): TeaserParts {
  const delta = target - now;
  if (delta <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  return {
    days: Math.floor(delta / 86_400_000),
    hours: Math.floor(delta / 3_600_000) % 24,
    minutes: Math.floor(delta / 60_000) % 60,
    seconds: Math.floor(delta / 1_000) % 60,
    done: false,
  };
}

export const pad2 = (n: number): string => String(n).padStart(2, "0");

export type TeaserPhase = "countdown" | "live" | "ended";

/**
 * Phase at `now` for a teaser targeting `target`.
 * `liveWindowMs` (default 0) keeps a "live" window open after T-0 before
 * flipping to "ended" — zero means countdown → ended directly.
 */
export function teaserPhase(
  target: number,
  now: number = Date.now(),
  liveWindowMs = 0
): TeaserPhase {
  if (now < target) return "countdown";
  if (liveWindowMs > 0 && now < target + liveWindowMs) return "live";
  return "ended";
}

/**
 * Resolve a teaser's target instant: the env override (previews/staging)
 * wins, otherwise the event's fallback ISO. Unparseable input resolves to
 * epoch — a broken countdown reads as already ended, never as NaN.
 */
export function parseTeaserTarget(fallbackISO: string, envRaw?: string): number {
  const envT = envRaw ? Date.parse(envRaw) : NaN;
  if (Number.isFinite(envT)) return envT;
  const fallbackT = Date.parse(fallbackISO);
  return Number.isFinite(fallbackT) ? fallbackT : 0;
}

/** Angel value — repeated identical nonzero digits (11…99, 111…999, …). */
export function isAngelValue(n: number): boolean {
  return /^(\d)\1+$/.test(String(Math.abs(n)));
}

/** Per-cell angel flags for a DD:HH:MM:SS row. */
export function angelRuns(vals: number[]): boolean[] {
  return vals.map(isAngelValue);
}

/**
 * "Sun, 4 Oct 2026, 16:00" — the instant rendered in the teaser's own
 * timezone (e.g. Africa/Johannesburg → SAST), regardless of visitor zone.
 */
export function formatTeaserDayLabel(at: number, timeZone: string, locale = "en-ZA"): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(at));
}

/** The same instant in the visitor's local zone — paired with "your time". */
export function formatTeaserLocalLabel(at: number, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(at));
}
