/**
 * Countdown time math, vendored from `@meymatrix/ui/meycult/unveil`. Pure
 * functions, no brand layer.
 */
export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

const TZ = "Africa/Johannesburg";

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

/** "<weekday> <day> <month> <year>, <HH:MM>" in the festival's own timezone. */
export function dayLabel(at: number): string {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(at));
}

/* ------------------------------------------------------------------ */
/* Angel-number recognition. A cell is angelic when it is a single      */
/* digit inside an adjacent run of equals, or a repdigit (00, 11, 55). */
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

export function angelRuns(values: number[]): boolean[] {
  return values.map((v, i) => {
    if (!isSingle(v) && !isRepdigit(v)) return false;
    if (isRepdigit(v)) return true;
    const left = i > 0 && values[i - 1] === v;
    const right = i + 1 < values.length && values[i + 1] === v;
    return left || right;
  });
}
