/** Chart-table formatting helpers: money in integer cents, mono
 * coordinates, and leg distances between stops. */

export function formatMoney(cents: number, currency: string): string {
  const major = cents / 100;
  try {
    return new Intl.NumberFormat("en-ZA", {
      style: "currency",
      currency,
      minimumFractionDigits: major % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${(cents / 100).toFixed(2)}`;
  }
}

export function formatConverted(cents: number, rate: number, currency: string): string {
  const major = (cents / 100) * rate;
  try {
    return new Intl.NumberFormat("en-ZA", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(major);
  } catch {
    return `${currency} ${Math.round(major)}`;
  }
}

/** `-33.9249° · 18.4241°` — the coordinate pair every pin is ruled by. */
export function formatCoords(lat: number, lng: number): string {
  const la = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`;
  const lo = `${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
  return `${la} · ${lo}`;
}

/** Short mono fix: `33.9249S 018.4241E`. */
export function formatFix(lat: number, lng: number): string {
  const la = `${Math.abs(lat).toFixed(4)}${lat >= 0 ? "N" : "S"}`;
  const lo = `${Math.abs(lng).toFixed(4).padStart(7, "0")}${lng >= 0 ? "E" : "W"}`;
  return `${la} ${lo}`;
}

export function formatDay(iso: string | null): string {
  if (!iso) return "unscheduled";
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
}

export function formatDayLong(iso: string | null): string {
  if (!iso) return "unscheduled";
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Great-circle leg distance in km (haversine). */
export function legKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatKm(km: number): string {
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export const EXPENSE_CATEGORIES = [
  "Transport",
  "Stay",
  "Food",
  "Fuel",
  "Activities",
  "Gear",
  "Fees",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
