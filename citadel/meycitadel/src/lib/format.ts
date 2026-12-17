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

/** Rand from cents — manual grouping via formatNumber (see header). */
export function formatZar(cents: number): string {
  const rand = cents / 100;
  const whole = Math.trunc(rand);
  const frac = Math.abs(Math.round((rand - whole) * 100));
  const body = frac > 0 ? `${formatNumber(whole)}.${String(frac).padStart(2, "0")}` : formatNumber(whole);
  return `R${body}`;
}

/** Minutes-after-midnight → "06:30". */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
