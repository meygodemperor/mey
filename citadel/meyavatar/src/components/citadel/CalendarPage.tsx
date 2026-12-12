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
      <section className="av-section-tight calendar-page-lock">
        <div className="av-container">
          <div className="mx-auto grid w-full max-w-3xl gap-6">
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
            onSelect={setSelected}
            onAdjacentSelect={(date) => {
              setViewYear(date.year);
              setViewMonth(date.monthIndex);
            }}
          />

          <div className="flex w-full items-center rounded-xl border-2 border-av-ink bg-white px-4 py-3 shadow-[3px_3px_0_#1a0b0b]">
            <div className="grid flex-[0.8] place-items-center">
              <span className="block h-16 w-16" aria-hidden="true">
                <MeyEye element={dayElement(selected.dayName)} fluid crop centerPupil label="" />
              </span>
            </div>
            <div className="-ml-10 flex-[1.2]">
              <p className="font-heading m-0 text-xl leading-tight font-bold text-av-ink">{selected.dayName}</p>
              <p className="m-0 text-sm text-av-ink/70">
                {selected.day} {selected.monthName} · {calendarEraLabel(selected.year)}
              </p>
              <p aria-hidden="true" className="m-0 leading-none text-av-ink/50">
                •
              </p>
              <p className="m-0 text-sm text-av-ink/70">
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
