/**
 * SaCalendar — the SA month grid and month/year picker, shared by the
 * calendar page and the journal date picker. Cells carry each day's eye;
 * months start where the 14-day cycle falls, with grayed spill-over days
 * from the neighboring months. Selection is an orange border (today is
 * filled); clicking a spill-over day jumps to its month.
 */
"use client";

import { useEffect, useState } from "react";
import { MeyActionButton, MeyDialog, MeyEye, type MeyGatewayElement } from "@meymatrix/ui";
import {
  CALENDAR_MONTHS,
  calendarFromDate,
  calendarMonthLength,
  dateFromCalendar,
  calendarEraLabel,
  isCalendarFlightYear,
  type CalendarDate,
} from "@/lib/calendar";

export function dayElement(dayName: string): MeyGatewayElement {
  return dayName.slice(0, -3).toLowerCase() as MeyGatewayElement;
}

export interface SaMonthGridProps {
  year: number;
  monthIndex: number;
  /** Currently selected SA date, if any. */
  selected?: CalendarDate | null;
  /** Highlighted as today (orange fill) when in this month. */
  today?: CalendarDate | null;
  onSelect: (date: CalendarDate) => void;
  /** Fired when a spill-over day from another month is picked. */
  onAdjacentSelect?: (date: CalendarDate) => void;
  /**
   * "comfortable" (calendar page): wider-shorter cells, day number tucked
   * in the corner, eye dominant. "compact" (journal picker): the original
   * stacked number-over-small-eye cell.
   */
  density?: "comfortable" | "compact";
}

export function SaMonthGrid({ year, monthIndex, selected, today, onSelect, onAdjacentSelect, density = "compact" }: SaMonthGridProps) {
  const comfortable = density === "comfortable";
  const daysInMonth = calendarMonthLength(monthIndex, year);
  const cells = Array.from({ length: daysInMonth }, (_, i) =>
    calendarFromDate(dateFromCalendar(year, monthIndex, i + 1)),
  );

  function shiftedMonth(delta: number) {
    let month = monthIndex + delta;
    let y = year;
    while (month < 0) {
      month += CALENDAR_MONTHS.length;
      y -= 1;
    }
    while (month >= CALENDAR_MONTHS.length) {
      month -= CALENDAR_MONTHS.length;
      y += 1;
    }
    return { year: y, monthIndex: month };
  }

  const lead = cells[0].dayIndex % 7;
  const prevSlot = shiftedMonth(-1);
  const prevDays = calendarMonthLength(prevSlot.monthIndex, prevSlot.year);
  const leadCells = Array.from({ length: lead }, (_, i) =>
    calendarFromDate(dateFromCalendar(prevSlot.year, prevSlot.monthIndex, prevDays - lead + 1 + i)),
  );
  const nextSlot = shiftedMonth(1);
  const trailCount = (7 - ((lead + daysInMonth) % 7)) % 7;
  const trailCells = Array.from({ length: trailCount }, (_, i) =>
    calendarFromDate(dateFromCalendar(nextSlot.year, nextSlot.monthIndex, i + 1)),
  );
  const gridCells = [...leadCells, ...cells, ...trailCells];

  return (
    <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label={`${CALENDAR_MONTHS[monthIndex].name}, year ${year} SA`}>
      {gridCells.map((cell) => {
        const isAdjacent = cell.year !== year || cell.monthIndex !== monthIndex;
        const isToday = Boolean(
          today && cell.year === today.year && cell.monthIndex === today.monthIndex && cell.day === today.day,
        );
        const isSelectedRow = Boolean(
          selected &&
            cell.year === selected.year &&
            cell.monthIndex === selected.monthIndex &&
            cell.day === selected.day,
        );
        return (
          <div
            key={`${cell.year}-${cell.monthIndex}-${cell.day}`}
            role="gridcell"
            aria-label={`${cell.day} ${cell.monthName}, ${cell.dayName}`}
            onClick={() => {
              onSelect(cell);
              if (isAdjacent) onAdjacentSelect?.(cell);
            }}
            style={isSelectedRow && !isToday ? { borderColor: "#ff4400" } : undefined}
            className={`flex cursor-pointer items-center justify-center rounded-lg border-2 border-av-ink text-center shadow-[3px_3px_0_#1a0b0b] ${
              comfortable ? "relative aspect-[6/5] px-1 py-1" : "aspect-[4/5] flex-col gap-0.5 px-1 py-1"
            } ${isToday ? "bg-[#ff4400] text-white" : "bg-white text-av-ink"} ${isAdjacent ? "opacity-45" : ""}`}
          >
            {comfortable ? (
              <>
                <span className="font-heading absolute top-1 left-1.5 text-sm leading-none font-bold sm:text-base">{cell.day}</span>
                <span className="block w-[66%]" aria-hidden="true">
                  <MeyEye element={dayElement(cell.dayName)} fluid crop centerPupil label="" />
                </span>
              </>
            ) : (
              <>
                <span className="font-heading text-lg leading-none font-bold">{cell.day}</span>
                <span className="block h-6 w-6" aria-hidden="true">
                  <MeyEye element={dayElement(cell.dayName)} fluid crop centerPupil label="" />
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

export interface SaMonthYearPickerProps {
  open: boolean;
  year: number;
  monthIndex: number;
  onClose: () => void;
  onPick: (year: number, monthIndex: number) => void;
}

/** Month/year picker dialog — year stepper + 12 month buttons. */
export function SaMonthYearPicker({ open, year, monthIndex, onClose, onPick }: SaMonthYearPickerProps) {
  const [pickerYear, setPickerYear] = useState(year);
  useEffect(() => {
    if (open) setPickerYear(year);
  }, [open, year]);
  return (
    <MeyDialog
      element="sun"
      open={open}
      onClose={onClose}
      label="Select month and year"
      size="md"
    >
      <div className="grid gap-4">
        <p className="av-h3 m-0 text-center">Select month and year</p>
        <div className="flex items-center justify-center gap-3">
          <MeyActionButton
            element="sun"
            color="sun"
            icon="arrowLeft"
            label="Previous year"
            size="sm"
            onClick={() => setPickerYear((y) => y - 1)}
          />
          <span className="font-heading text-2xl leading-none font-bold text-av-ink">{calendarEraLabel(pickerYear)}</span>
          <MeyActionButton
            element="sun"
            color="sun"
            icon="arrowRight"
            label="Next year"
            size="sm"
            onClick={() => setPickerYear((y) => y + 1)}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {CALENDAR_MONTHS.map((month, i) => {
            const isCurrent = pickerYear === year && i === monthIndex;
            return (
              <button
                key={month.id}
                type="button"
                aria-label={month.name}
                aria-pressed={isCurrent}
                onClick={() => {
                  onPick(pickerYear, i);
                  onClose();
                }}
                className={`rounded-lg border-2 border-av-ink px-2 py-2 text-center shadow-[3px_3px_0_#1a0b0b] ${
                  isCurrent ? "bg-[#ff4400] text-white" : "bg-white text-av-ink"
                }`}
              >
                <span className="mx-auto block h-9 w-9" aria-hidden="true">
                  <MeyEye element={month.element as MeyGatewayElement} fluid crop centerPupil label="" />
                </span>
                <span className={`block text-[11px] leading-tight ${isCurrent ? "text-white/85" : "text-av-ink/60"}`}>
                  {calendarMonthLength(i, pickerYear)} days
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </MeyDialog>
  );
}

/** Month title card (prev / title / next) — clicking the title opens the picker. */
export function SaMonthTitle({
  year,
  monthIndex,
  onPrev,
  onNext,
  onPick,
}: {
  year: number;
  monthIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onPick: (year: number, monthIndex: number) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  return (
    <>
      <div className="flex items-center justify-between">
        <MeyActionButton element="sun" color="sun" icon="arrowLeft" label="Previous month" size="sm" onClick={onPrev} />
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          aria-label={`Select month and year, currently ${CALENDAR_MONTHS[monthIndex].name} ${calendarEraLabel(year)}`}
          className="flex items-center gap-3 rounded-xl border-2 border-av-ink bg-white px-4 py-2 shadow-[3px_3px_0_#1a0b0b]"
        >
          <span className="block h-9 w-9 shrink-0" aria-hidden="true">
            <MeyEye element={CALENDAR_MONTHS[monthIndex].element as MeyGatewayElement} fluid crop centerPupil label="" />
          </span>
          <span className="text-left">
            <span className="font-heading block text-2xl leading-none font-bold text-av-ink">
              {CALENDAR_MONTHS[monthIndex].name}
            </span>
            <span className="block text-sm font-bold text-av-ink/60">
              {calendarEraLabel(year)}{isCalendarFlightYear(year) ? " · flight year" : ""}
            </span>
          </span>
        </button>
        <MeyActionButton element="sun" color="sun" icon="arrowRight" label="Next month" size="sm" onClick={onNext} />
      </div>
      <SaMonthYearPicker
        open={pickerOpen}
        year={year}
        monthIndex={monthIndex}
        onClose={() => setPickerOpen(false)}
        onPick={onPick}
      />
    </>
  );
}
