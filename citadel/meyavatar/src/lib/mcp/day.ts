/**
 * MeyAvatar MCP days — the board's day is device-local and starts at 3am, so
 * the small hours still belong to yesterday. The server reads the timezone
 * captured on the consent page; without one it falls back to UTC.
 */
export const MEY_MCP_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** The board's day shape — `YYYY-MM-DD`. */
export function meyMcpDayKey(date: Date, timezone: string | null): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone ?? "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Today in the user's day — shifted back before 3am local. */
export function meyMcpToday(timezone: string | null): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone ?? "UTC",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? now.getHours());
  return meyMcpDayKey(hour < 3 ? new Date(now.getTime() - 86_400_000) : now, timezone);
}

/** N days before a day key — for history windows. */
export function meyMcpDaysBefore(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
