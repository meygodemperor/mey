/**
 * The SA calendar — Super Age, Year 1. Pure conversions between
 * Gregorian dates and the new calendar; the calendar page is its only
 * consumer for now, the rest of the app adopts it later.
 *
 * Anchor: 1 Bodhi (Abyssday) = 7 December 2026 (traditional calendar).
 * Days run on a continuous 14-day cycle that never resets at month or
 * year boundaries. Months: 30/30/31 repeating (364 days), except every
 * 4th SA year Sun month gains 2 days and Lightning month gains 3 (369).
 * Only Bodhi has a proper month name so far; every other month is
 * called by its element ("Abyss month", "Cross month", …).
 * Dates before the anchor count backwards proleptically (Year 0, -1…).
 */

export const CALENDAR_ANCHOR = { year: 2026, month: 11, day: 7 } as const;

export const CALENDAR_DAY_NAMES = [
  "Abyssday",
  "Fireday",
  "Earthday",
  "Waterday",
  "Airday",
  "Skyday",
  "Sunday",
  "Abyssday",
  "Shadowday",
  "Wheelday",
  "Treeday",
  "Crossday",
  "Skyday",
  "Lightningday",
] as const;

export interface CalendarMonthDef {
  id: string;
  /** Display name — Bodhi is proper-named; the rest are element-months. */
  name: string;
  /** The month's eye element (Bodhi is tree). */
  element: string;
  days: number;
  /** Extra days in every 4th SA year. */
  flightExtra?: number;
}

export const CALENDAR_MONTHS: CalendarMonthDef[] = [
  { id: "bodhi", element: "tree", name: "Bodhi", days: 30 },
  { id: "abyss", element: "abyss", name: "Abyss month", days: 30 },
  { id: "shadow", element: "shadow", name: "Shadow month", days: 31 },
  { id: "water", element: "water", name: "Water month", days: 30 },
  { id: "earth", element: "earth", name: "Earth month", days: 30 },
  { id: "sun", element: "sun", name: "Sun month", days: 31, flightExtra: 2 },
  { id: "lightning", element: "lightning", name: "Lightning month", days: 30, flightExtra: 3 },
  { id: "air", element: "air", name: "Air month", days: 30 },
  { id: "fire", element: "fire", name: "Fire month", days: 31 },
  { id: "cross", element: "cross", name: "Cross month", days: 30 },
  { id: "sky", element: "sky", name: "Sky month", days: 30 },
  { id: "wheel", element: "wheel", name: "Wheel month", days: 31 },
];

export interface CalendarDate {
  era: "SA";
  year: number;
  /** 0-based month index into CALENDAR_MONTHS. */
  monthIndex: number;
  monthName: string;
  day: number;
  /** 0-based position in the 14-day cycle. */
  dayIndex: number;
  dayName: string;
  /** Week within the 14-day cycle: 1 (positions 0-6) or 2 (7-13). */
  week: 1 | 2;
}

export function isCalendarFlightYear(year: number): boolean {
  return ((year % 4) + 4) % 4 === 0;
}

export function calendarMonthLength(monthIndex: number, year: number): number {
  const def = CALENDAR_MONTHS[monthIndex];
  if (!def) throw new Error(`calendarMonthLength: monthIndex ${monthIndex} out of range`);
  return def.days + (isCalendarFlightYear(year) ? (def.flightExtra ?? 0) : 0);
}

export function calendarYearLength(year: number): number {
  return CALENDAR_MONTHS.reduce((sum, _def, i) => sum + calendarMonthLength(i, year), 0);
}

function dayNameAt(epochDay: number): { dayIndex: number; dayName: string; week: 1 | 2 } {
  const dayIndex = ((epochDay % 14) + 14) % 14;
  return { dayIndex, dayName: CALENDAR_DAY_NAMES[dayIndex], week: dayIndex < 7 ? 1 : 2 };
}

/** Whole days from the anchor to a UTC calendar date's y/m/d parts. */
function epochDayOf(year: number, monthIndex: number, day: number): number {
  const ms =
    Date.UTC(year, monthIndex, day) -
    Date.UTC(CALENDAR_ANCHOR.year, CALENDAR_ANCHOR.month, CALENDAR_ANCHOR.day);
  return Math.round(ms / 86_400_000);
}

/** Gregorian date (read in UTC parts) → SA calendar date. */
export function calendarFromDate(date: Date): CalendarDate {
  let remaining = epochDayOf(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const epochDay = remaining;

  let year = 1;
  while (remaining < 0) {
    year -= 1;
    remaining += calendarYearLength(year);
  }
  while (remaining >= calendarYearLength(year)) {
    remaining -= calendarYearLength(year);
    year += 1;
  }

  let monthIndex = 0;
  while (remaining >= calendarMonthLength(monthIndex, year)) {
    remaining -= calendarMonthLength(monthIndex, year);
    monthIndex += 1;
  }

  return {
    era: "SA",
    year,
    monthIndex,
    monthName: CALENDAR_MONTHS[monthIndex].name,
    day: remaining + 1,
    ...dayNameAt(epochDay),
  };
}

/** SA calendar date → Gregorian date (UTC noon, DST-proof). */
export function dateFromCalendar(year: number, monthIndex: number, day: number): Date {
  if (!CALENDAR_MONTHS[monthIndex]) {
    throw new Error(`dateFromCalendar: monthIndex ${monthIndex} out of range`);
  }
  let epochDay = 0;
  if (year >= 1) {
    for (let y = 1; y < year; y += 1) epochDay += calendarYearLength(y);
  } else {
    for (let y = 0; y >= year; y -= 1) epochDay -= calendarYearLength(y);
  }
  for (let m = 0; m < monthIndex; m += 1) epochDay += calendarMonthLength(m, year);
  epochDay += day - 1;

  const ms =
    Date.UTC(CALENDAR_ANCHOR.year, CALENDAR_ANCHOR.month, CALENDAR_ANCHOR.day) +
    epochDay * 86_400_000;
  return new Date(ms);
}

/** Era label for an SA year number: "1 SA" on/after Year 1; before it,
 * the Gregorian year that SA year starts in, with AD. */
export function calendarEraLabel(year: number): string {
  if (year >= 1) return `${year} SA`;
  return `${dateFromCalendar(year, 0, 1).getUTCFullYear()} AD`;
}

/** Era suffix: SA years from the anchor (7 Dec 2026) on; before it, the
 * normal Gregorian year with AD. */
export function calendarEraSuffix(date: CalendarDate): string {
  if (date.year >= 1) return `${date.year} SA`;
  const gregorianYear = dateFromCalendar(date.year, date.monthIndex, date.day).getUTCFullYear();
  return `${gregorianYear} AD`;
}

/** e.g. "6 Bodhi, Skyday · 1 SA" */
export function formatCalendarDate(date: CalendarDate): string {
  return `${date.day} ${date.monthName}, ${date.dayName} · ${calendarEraSuffix(date)}`;
}

/** Short SA date for plates/kickers: "4 Bodhi 1 SA", "31 Wheel month 2026 AD". */
export function formatCalendarShort(date: CalendarDate): string {
  return `${date.day} ${date.monthName} ${calendarEraSuffix(date)}`;
}

/** Gregorian storage key ("2026-12-07") → SA calendar date. */
export function calendarFromIsoDay(iso: string): CalendarDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  return calendarFromDate(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
}

/** SA calendar date → Gregorian storage key ("2026-12-07"). */
export function isoDayFromCalendar(year: number, monthIndex: number, day: number): string {
  const d = dateFromCalendar(year, monthIndex, day);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${mm}-${dd}`;
}
