/**
 * Citadel — the board's history window. 66 days ending at the board's
 * today (its 3am rule), one mark per element-day. The mirror holds the
 * whole history; the citadel views window it, so everything here is a pure
 * function over day keys and the stores' live snapshots — no extra fetches.
 */
import { formatDateLong, type MeyGatewayElement } from "@meymatrix/ui";
import { GATEWAY_ORDER } from "@meymatrix/ui";
import type { MeyQuestAwardRow } from "./quests";
import { meyDayKey, meyToday, type MeyTranscendRow } from "./transcend";
import { calendarFromIsoDay, formatCalendarDate, formatCalendarShort } from "./calendar";

/** The rolling window — 33 days of the board, today pinned at the edge.
 * Sized to fit the container on desktop; phones pass a smaller count that
 * fits their viewport (the stage picks it from the sm breakpoint). */
export const CITADEL_WINDOW_DAYS = 33;

/** The window walked newest-first: today, yesterday, back through the window. */
function walkMeyWindowDays(count: number): string[] {
  const cursor = new Date();
  if (cursor.getHours() < 3) cursor.setDate(cursor.getDate() - 1);
  const days: string[] = [];
  for (let i = 0; i < count; i++) {
    days.push(meyDayKey(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

/** Oldest first — the heatmap's left-to-right order, today at its right edge. */
export function citadelWindowDays(count: number = CITADEL_WINDOW_DAYS): string[] {
  return walkMeyWindowDays(count).reverse();
}

/** Newest-first — the day cards' list order, today at the top. */
export function citadelDaysNewestFirst(count: number = CITADEL_WINDOW_DAYS): string[] {
  return walkMeyWindowDays(count);
}

/** The score split for one day — board dones plus that day's banked bonus. */
export interface MeyDayScore {
  day: string;
  score: number;
  dones: number;
  bonus: number;
}

export function meyDayScore(
  day: string,
  boardRows: MeyTranscendRow[],
  awards: MeyQuestAwardRow[],
): MeyDayScore {
  const dones = boardRows.filter((row) => row.day === day && row.status === "done").length;
  const bonus = awards
    .filter((award) => award.day === day)
    .reduce((sum, award) => sum + award.points, 0);
  return { day, score: dones + bonus, dones, bonus };
}

/** The day's done elements, in the gateway's paint order. */
export function meyDayDoneElements(
  day: string,
  boardRows: MeyTranscendRow[],
): MeyGatewayElement[] {
  const done = new Set(
    boardRows.filter((row) => row.day === day && row.status === "done").map((row) => row.element),
  );
  return GATEWAY_ORDER.filter((element) => done.has(element));
}

/** Human label for a day key, in the SA calendar — "6 Bodhi, Skyday · 1 SA".
 * Falls back to the traditional long form for malformed keys. */
export function meyDayLabel(day: string): string {
  const cal = calendarFromIsoDay(day);
  return cal ? formatCalendarDate(cal) : formatDateLong(`${day}T12:00:00`);
}

/** Short label for a day card — SA short form ("6 Bodhi 1 SA"). */
export function meyDayCardLabel(day: string): string {
  const cal = calendarFromIsoDay(day);
  if (cal) return formatCalendarShort(cal);
  return meyDayDate(day).toLocaleDateString("en-ZA", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** Month tick for a day key — the short month ("Nov") on its first day,
 * null otherwise. The heatmap's top row shows where each month begins. */
export function meyDayMonthTick(day: string): string | null {
  const cal = calendarFromIsoDay(day);
  if (cal) return cal.day === 1 ? cal.monthName.split(" ")[0] : null;
  const date = meyDayDate(day);
  return date.getDate() === 1
    ? (date.toLocaleDateString("en-ZA", { month: "short" }) ?? null)
    : null;
}

function meyDayDate(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

/** True when the day key is a real calendar date, not after the board's
 * today, and well-formed — the `[day]` route's param gate. */
export function meyDayValid(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [year, month, date] = day.split("-").map(Number);
  const parsed = new Date(year, month - 1, date);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== date
  ) {
    return false;
  }
  return day <= meyToday();
}
