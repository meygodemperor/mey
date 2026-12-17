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

/** Metric value with up to 3 decimals, trailing zeros trimmed (no locale). */
export function formatMetric(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 1000) return formatNumber(Math.round(n));
  const s = n.toFixed(3).replace(/\.?0+$/, "");
  const [whole, frac] = s.split(".");
  const neg = whole.startsWith("-") ? "-" : "";
  const digits = whole.replace("-", "");
  let grouped = "";
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) grouped += ",";
    grouped += digits[i];
  }
  return neg + grouped + (frac ? `.${frac}` : "");
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
