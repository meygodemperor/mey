/**
 * CalendarPage — the SA calendar for the current month. Isolated to this
 * page for now: month navigation via the title card, today highlighted,
 * every day cell named by the 14-day cycle with its eye. Clicking a day
 * shows its detail panel below the grid.
 */
"use client";

import { useMemo, useState } from "react";
import { MeyEye } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { SaMonthGrid, SaMonthTitle, dayElement } from "@/components/calendar/SaCalendar";
import {
  CALENDAR_MONTHS,
  calendarEraLabel,
  calendarFromDate,
  dateFromCalendar,
  type CalendarDate,
} from "@/lib/calendar";

const GREGORIAN_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function CalendarPage() {
  const today = useMemo(() => {
    const now = new Date();
    return calendarFromDate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
  }, []);
  const [viewYear, setViewYear] = useState(today.year);
  const [viewMonth, setViewMonth] = useState(today.monthIndex);
  const [selected, setSelected] = useState<CalendarDate>(today);

  function stepMonth(delta: number) {
    let month = viewMonth + delta;
    let year = viewYear;
    while (month < 0) {
      month += CALENDAR_MONTHS.length;
      year -= 1;
    }
    while (month >= CALENDAR_MONTHS.length) {
      month -= CALENDAR_MONTHS.length;
      year += 1;
    }
    setViewMonth(month);
    setViewYear(year);
  }

  return (
    <>
      <SeatSlugHeader
        title="Calendar"
        centerHref="/citadel"
        eyes={[
          { element: "air", label: "Citadel", href: "/citadel" },
          { element: "air", label: "Calendar", href: "/citadel/calendar" },
        ]}
        prev={{ label: "History", href: "/citadel/history" }}
        next={{ label: "History", href: "/citadel/history" }}
      />
      {/* The calendar block is vertically centred in the space between the
          fixed seat header (spacer 7.25rem; +8rem desktop nav pad) and the
          mobile dock clearance (7rem) — same centred composition on every
          viewport, instead of hugging the top on mobile. */}
      <section className="av-section-tight calendar-page-lock flex min-h-[calc(100dvh-14.25rem)] flex-col justify-center sm:min-h-[calc(100dvh-15.25rem)]">
        <div className="av-container w-full">
          {/* Height-locked page (100dvh, no scroll): the column width is
              capped by viewport height too, so the title, grid and the
              conversion bar below all fit above the fold on desktop. */}
          <div
            className="mx-auto grid w-full gap-4 sm:max-w-[clamp(19rem,calc(100dvh-23rem),36rem)]"
          >
          <SaMonthTitle
            year={viewYear}
            monthIndex={viewMonth}
            onPrev={() => stepMonth(-1)}
            onNext={() => stepMonth(1)}
            onPick={(y, m) => {
              setViewYear(y);
              setViewMonth(m);
            }}
          />

          <SaMonthGrid
            year={viewYear}
            monthIndex={viewMonth}
            selected={selected}
            today={today}
            density="comfortable"
            onSelect={setSelected}
            onAdjacentSelect={(date) => {
              setViewYear(date.year);
              setViewMonth(date.monthIndex);
            }}
          />

          {/* Conversion bar — the selected day in SA ↔ Gregorian. */}
          <div
            className="flex w-full items-center gap-3 rounded-xl border-2 border-av-ink bg-white px-4 py-3 shadow-[3px_3px_0_#1a0b0b]"
            aria-label={`Selected day: ${selected.dayName}, ${selected.day} ${selected.monthName}, ${calendarEraLabel(selected.year)}, which is ${GREGORIAN_FORMAT.format(dateFromCalendar(selected.year, selected.monthIndex, selected.day))} in the Gregorian calendar`}
          >
            <span className="block h-12 w-12 shrink-0" aria-hidden="true">
              <MeyEye element={dayElement(selected.dayName)} fluid crop centerPupil label="" />
            </span>
            <div className="min-w-0" aria-hidden="true">
              <p className="font-heading m-0 truncate text-lg leading-tight font-bold text-av-ink">{selected.dayName}</p>
              <p className="m-0 text-sm whitespace-nowrap text-av-ink/70">
                {selected.day} {selected.monthName} · {calendarEraLabel(selected.year)}
              </p>
            </div>
            <span aria-hidden="true" className="font-heading mx-auto text-xl leading-none font-bold text-av-ink/50">
              →
            </span>
            <div className="shrink-0 text-right" aria-hidden="true">
              <p className="m-0 text-[11px] leading-tight font-bold tracking-[0.18em] text-av-ink/50 uppercase">Gregorian</p>
              <p className="m-0 text-sm font-bold whitespace-nowrap text-av-ink">
                {GREGORIAN_FORMAT.format(dateFromCalendar(selected.year, selected.monthIndex, selected.day))}
              </p>
            </div>
          </div>
          </div>
        </div>
      </section>
    </>
  );
}
