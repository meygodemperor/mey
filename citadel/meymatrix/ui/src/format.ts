/**
 * Deterministic formatting helpers shared by kit components and apps.
 * Locale-free by default so SSR and client renders agree (slim Node ICU
 * throws on named locales like "en-ZA" — round 8/9 lesson). Round 12:
 * extracted from MeyUsageMeter (still re-exported there for compat) so
 * apps stop hand-rolling money/date/grouping helpers per app.
 */

/** Manual thousands grouping — never toLocaleString(named locale). */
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

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Deterministic "D Mon YYYY" — locale-free so SSR/client agree. */
export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

/** Deterministic "Weekday, D Month YYYY" (e.g. "Friday, 1 January 2027"). */
export function formatDateLong(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "")}k`;
  return String(Math.round(n));
}

/**
 * Integer-cents money: `formatMoneyCents(2850000, "ZAR")` → "ZAR 28,500"
 * (whole majors when no cents remain). Uses Intl when the runtime locale
 * data exists, falls back to manual grouping — never throws.
 */
export function formatMoneyCents(cents: number, currency: string, locale?: string): string {
  const major = cents / 100;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: major % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    const sign = cents < 0 ? "-" : "";
    const abs = Math.abs(cents);
    const whole = formatNumber(Math.trunc(abs / 100));
    const frac = abs % 100;
    return `${currency} ${sign}${whole}${frac ? `.${String(frac).padStart(2, "0")}` : ""}`;
  }
}
