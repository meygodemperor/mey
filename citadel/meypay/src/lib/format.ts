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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mm}`;
}

const CURRENCY_SYMBOL: Record<string, string> = {
  USD: "$",
  ZAR: "R",
  EUR: "€",
  GBP: "£",
};

/** Ledger-voice money: grouped major units + two decimals, always mono-drawn. */
export function formatMoney(cents: number, currency = "USD"): string {
  const sym = CURRENCY_SYMBOL[currency] ?? `${currency} `;
  const neg = cents < 0;
  const abs = Math.abs(Math.trunc(cents));
  const major = Math.floor(abs / 100);
  const minor = String(abs % 100).padStart(2, "0");
  return `${neg ? "-" : ""}${sym}${formatNumber(major)}.${minor}`;
}

/** Compact id for tables: first 8 of the uuid. */
export function shortId(id: string): string {
  return id.slice(0, 8);
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isToday(iso: string): boolean {
  return iso.slice(0, 10) === todayKey();
}

export function parseMoneyToCents(raw: string): number | null {
  const n = Number(raw.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}
