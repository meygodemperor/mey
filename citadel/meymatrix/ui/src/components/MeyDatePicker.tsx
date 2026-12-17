"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { themeVarsFor, useMeyMode } from "../brand/MeyMode";
import { MeyCalendarPicker } from "./MeyCalendarPicker";
import { cn } from "../cn";

export interface MeyDatePickerProps {
  /** Element brand — selects tokens/implementation. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Selected day as ISO `yyyy-mm-dd`. Controlled when provided. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (iso: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  label?: string;
  /** id for the trigger button — wire a visible <MeyLabel htmlFor> to it. */
  id?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyDatePickerImplProps extends MeyDatePickerProps {
  element: MeyElement;
}

function format(iso: string | null | undefined): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * MeyDatePicker — a normal-looking field that opens a `MeyCalendarPicker`
 * popover on click. Element-aware proxy; an element may replace it via
 * `components.MeyDatePicker`.
 */
export function MeyDatePicker(props: MeyDatePickerProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyDatePicker");
  const Impl = resolveMeyComponent<MeyDatePickerImplProps>(element, "MeyDatePicker", MeyDatePickerImpl);
  return <Impl {...props} element={element} />;
}

export function MeyDatePickerImpl({
  element,
  value,
  defaultValue = null,
  onChange,
  min,
  max,
  placeholder = "Pick a date",
  label = "Date",
  id,
  className,
  style,
}: MeyDatePickerImplProps) {
  const { mode, packId } = useMeyMode();
  const [inner, setInner] = useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : inner;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (iso: string) => {
    if (value === undefined) setInner(iso);
    onChange?.(iso);
    setOpen(false);
  };

  return (
    <div
      ref={ref}
      className={cn("relative", className)}
      data-mey-datepicker
      data-element={element}
      style={{ ...themeVarsFor(element, mode, packId), ...style }}
    >
      <button
        id={id}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2 text-left text-sm outline-none focus:border-primary",
          open && "border-primary",
        )}
      >
        <span className={selected ? "text-foreground" : "text-muted-foreground"}>
          {format(selected) || placeholder}
        </span>
        <span aria-hidden="true" className="text-muted-foreground">
          ▾
        </span>
      </button>

      {open && (
        <div
          className="absolute left-0 top-[calc(100%+0.4rem)] z-30"
          role="dialog"
          aria-label={label}
        >
          <MeyCalendarPicker
            element={element}
            value={selected}
            onChange={pick}
            min={min}
            max={max}
            label={label}
            className="shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
          />
        </div>
      )}
    </div>
  );
}
