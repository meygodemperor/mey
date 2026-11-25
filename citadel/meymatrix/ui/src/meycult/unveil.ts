/**
 * MeyCult unveil constants — single source of truth for the countdown.
 * Target: Fri 23 Oct 2026, 19:00 SAST (Africa/Johannesburg, UTC+2, no DST).
 * Overridable via NEXT_PUBLIC_UNVEIL_DATE (ISO with offset) for previews.
 *
 * Ported from the abyss obelisk vendor core; pure time math (formerly
 * @meyvoid/core) is inlined here so @meycult/core has no void dependency.
 */

export const UNVEIL_TZ = "Africa/Johannesburg";

export const UNVEIL_DEFAULT_ISO = "2026-10-23T19:00:00+02:00";

/** Live window after T-0 before flipping to the ended state. */
export const LIVE_WINDOW_MS = 3 * 3_600_000;

function resolveLaunchAt(): number {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const raw = env?.NEXT_PUBLIC_UNVEIL_DATE;
  const t = Date.parse(raw || UNVEIL_DEFAULT_ISO);
  return Number.isFinite(t) ? t : Date.parse(UNVEIL_DEFAULT_ISO);
}

export const UNVEIL_AT = resolveLaunchAt();

export type UnveilPhase = "countdown" | "live" | "ended";

export function unveilPhase(now: number = Date.now()): UnveilPhase {
  if (now < UNVEIL_AT) return "countdown";
  if (now < UNVEIL_AT + LIVE_WINDOW_MS) return "live";
  return "ended";
}

/** "16 Oct 2026, 19:00" — always rendered in unveil timezone (SAST). */
export function unveilDayLabel(at: number = UNVEIL_AT): string {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: UNVEIL_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(at));
}

/** Visitor-local rendering of the same instant. */
export function unveilLocalLabel(at: number = UNVEIL_AT): string {
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(at));
}

/* ------------------------------------------------------------------ */
/* Pure countdown time math. Zero brand logic.                         */
/* ------------------------------------------------------------------ */

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

export function diffParts(target: number, now: number = Date.now()): CountdownParts {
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

/* ------------------------------------------------------------------ */
/* Angel-number recognition. Pure, no dependencies.                    */
/*                                                                     */
/* A cell is angelic when it is a single digit inside an adjacent run  */
/* of equals, or its value is itself a repdigit (00, 11, 55 — glows    */
/* solo or in runs; 0 counts because it displays as "00").             */
/* ------------------------------------------------------------------ */

function isRepdigit(n: number): boolean {
  if (!Number.isInteger(n) || n < 0) return false;
  if (n === 0) return true;
  const s = String(n);
  return s.length >= 2 && s.split("").every((c) => c === s[0]);
}

function isSingle(n: number): boolean {
  return Number.isInteger(n) && n >= 0 && n <= 9;
}

/** Per-cell mask: true where the cell is angelic. */
export function angelRuns(values: number[]): boolean[] {
  return values.map((v, i) => {
    if (!isSingle(v) && !isRepdigit(v)) return false;
    if (isRepdigit(v)) return true;
    const left = i > 0 && values[i - 1] === v;
    const right = i + 1 < values.length && values[i + 1] === v;
    return left || right;
  });
}
