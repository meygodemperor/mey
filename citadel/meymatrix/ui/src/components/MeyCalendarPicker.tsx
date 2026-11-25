"use client";

import { useState, type CSSProperties } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { themeVarsFor, useMeyMode } from "../brand/MeyMode";
import { cn } from "../cn";

export interface MeyCalendarPickerProps {
  /** Element brand — selects tokens/implementation. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Selected day as ISO `yyyy-mm-dd`. Controlled when provided. */
  value?: string | null;
  /** Initial day (ISO) when uncontrolled. */
  defaultValue?: string | null;
  /** Fires with the picked day as ISO `yyyy-mm-dd`. */
  onChange?: (iso: string) => void;
  /** Earliest selectable day (ISO). */
  min?: string;
  /** Latest selectable day (ISO). */
  max?: string;
  /** Accessible label for the group. */
  label?: string;
  /** 0 = Sunday, 1 = Monday. Default 1. */
  weekStart?: 0 | 1;
  className?: string;
  style?: CSSProperties;
}

export interface MeyCalendarPickerImplProps extends MeyCalendarPickerProps {
  element: MeyElement;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Today's local date as ISO. */
export function meyTodayISO(): string {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseISO(s: string | null | undefined): { y: number; m: number; d: number } | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split("-").map(Number);
  return { y, m: m - 1, d };
}

/**
 * MeyCalendarPicker — a dependency-free month calendar. Element-aware proxy:
 * the fallback renders a token-themed grid; an element may replace it via
 * `components.MeyCalendarPicker`.
 */
export function MeyCalendarPicker(props: MeyCalendarPickerProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyCalendarPicker");
  const Impl = resolveMeyComponent<MeyCalendarPickerImplProps>(
    element,
    "MeyCalendarPicker",
    MeyCalendarPickerImpl,
  );
  return <Impl {...props} element={element} />;
}

export function MeyCalendarPickerImpl({
  element,
  value,
  defaultValue = null,
  onChange,
  min,
  max,
  label = "Pick a date",
  weekStart = 1,
  className,
  style,
}: MeyCalendarPickerImplProps) {
  const { mode } = useMeyMode();
  const [inner, setInner] = useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : inner;

  const [view, setView] = useState(() => {
    const p = parseISO(selected) ?? parseISO(meyTodayISO())!;
    return { y: p.y, m: p.m };
  });

  const tISO = meyTodayISO();

  const firstDow = new Date(view.y, view.m, 1).getDay();
  const offset = (firstDow - weekStart + 7) % 7;
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const labels = Array.from({ length: 7 }, (_, i) => WEEKDAYS[(weekStart + i) % 7]);

  const move = (delta: number) =>
    setView((v) => {
      const m = v.m + delta;
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });

  const pick = (d: number) => {
    const isoStr = iso(view.y, view.m, d);
    if ((min !== undefined && isoStr < min) || (max !== undefined && isoStr > max)) return;
    if (value === undefined) setInner(isoStr);
    onChange?.(isoStr);
  };

  return (
    <div
      className={cn(
        "mey-calendar w-max rounded-[var(--radius-lg,0.5rem)] border bg-card p-3 text-card-foreground",
        className,
      )}
      data-mey-calendar
      data-element={element}
      role="group"
      aria-label={label}
      style={{ ...themeVarsFor(element, mode), ...style }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label="Previous month"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-border text-foreground transition-colors hover:border-primary"
        >
          ‹
        </button>
        <span aria-live="polite" className="text-sm font-bold uppercase tracking-[0.1em] text-foreground">
          {MONTHS[view.m]} {view.y}
        </span>
        <button
          type="button"
          onClick={() => move(1)}
          aria-label="Next month"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-border text-foreground transition-colors hover:border-primary"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {labels.map((w, i) => (
          <span
            key={`h${i}`}
            aria-hidden="true"
            className="py-1 text-center font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
          >
            {w.slice(0, 2)}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} aria-hidden="true" />;
          const isoStr = iso(view.y, view.m, d);
          const isSel = selected === isoStr;
          const isToday = isoStr === tISO;
          const isDisabled =
            (min !== undefined && isoStr < min) || (max !== undefined && isoStr > max);
          return (
            <button
              key={isoStr}
              type="button"
              disabled={isDisabled}
              onClick={() => pick(d)}
              aria-pressed={isSel}
              aria-label={isoStr}
              className={cn(
                "flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-sm transition-colors",
                isSel
                  ? "bg-primary font-bold text-primary-foreground"
                  : "text-foreground hover:bg-accent",
                !isSel && isToday && "ring-1 ring-primary/60",
                isDisabled && "cursor-not-allowed opacity-30 hover:bg-transparent",
              )}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}
