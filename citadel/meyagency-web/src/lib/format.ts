/**
 * Client-safe formatters (Round 9 lesson: importing server data modules
 * from client components drags next/headers into the browser bundle).
 * Keep EVERYTHING in this file free of server-only imports so client
 * components can import it freely. Number grouping is manual — never
 * `toLocaleString` with a named locale: slim Node ICU builds throw on
 * locales like "en_ZA" (crashed MeyEmber's campaigns page in prod).
 */

export function formatNumber(n: number): string {
  const sign = n < 0 ? "-" : "";
  const digits = String(Math.abs(Math.trunc(n)));
  let out = "";
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ",";
    out += digits[i];
  }
  return sign + out;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** In-app points, grouped: 1,250 pts. Points are in-app only. */
export function formatPts(n: number): string {
  return `${formatNumber(n)} pts`;
}

/** Derived market odds share as a whole percent (null pool → "—"). */
export function formatPct(pct: number | null): string {
  if (pct === null || Number.isNaN(pct)) return "—";
  return `${Math.round(pct)}%`;
}
