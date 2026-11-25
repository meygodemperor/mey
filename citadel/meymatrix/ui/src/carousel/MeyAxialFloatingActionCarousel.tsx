"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { MeyCoreElement } from "../elements";
import { ELEMENTS } from "../elements";
import { emblemSpec } from "../emblems";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyEye } from "../eye/MeyEye";
import {
  MeyAxialCarousel,
  resolveCarouselElements,
  wrapIndex,
  type MeyAxialCarouselOrigin,
} from "./MeyAxialCarousel";
import "./floating.css";

export interface MeyAxialFloatingActionCarouselProps {
  /** Preset seating, or null for an explicit element list. Default sun. */
  origin?: MeyAxialCarouselOrigin;
  /** Explicit eyes. Required when origin is null; overrides presets otherwise. */
  elements?: MeyCoreElement[];
  /** Controlled selected index — same index semantics as MeyAxialCarousel. */
  value?: number;
  /** Uncontrolled initial selection. Default 0 (the enthroned center). */
  defaultValue?: number;
  onChange?: (index: number) => void;
  /** Static marks: no follow, no blink. Default off. */
  emblem?: boolean;
  /** Accessible label/title for the floating button. */
  label?: string;
  /** Accessible label for the carousel dialog. */
  carouselLabel?: string;
  /** Controlled bubble visibility. */
  open?: boolean;
  /** Uncontrolled initial bubble visibility. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** In-flow mode for docs previews; fixed bottom-right by default. */
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyAxialFloatingActionCarousel — a floating action eye that opens the
 * axial carousel above itself. The button always shows the selected element;
 * the bubble is the picker.
 *
 * The component owns the selected index so the FAB eye and the carousel
 * center stay in sync. Selection is instance-local unless `value` is supplied:
 * a mounted FAB never reads another picker's state. It is a universal
 * composition: the selected element voices the plate and bubble, while the
 * carousel handles the seating.
 */
export function MeyAxialFloatingActionCarousel({
  origin,
  elements,
  value,
  defaultValue = 0,
  onChange,
  emblem = false,
  label = "Choose an element",
  carouselLabel = "Element carousel",
  open,
  defaultOpen = false,
  onOpenChange,
  inline = false,
  className,
  style,
}: MeyAxialFloatingActionCarouselProps) {
  const items = resolveCarouselElements(
    { origin, elements },
    "MeyAxialFloatingActionCarousel",
  );
  if (items.length === 0) {
    throw new Error("MeyAxialFloatingActionCarousel: elements must not be empty.");
  }

  const [innerIndex, setInnerIndex] = useState(defaultValue);
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const selected = wrapIndex(items.length, value ?? innerIndex);
  const selectedElement = items[selected];
  const theme = useMeyElementTheme(selectedElement);
  // Cropped eyes use each element's asymmetric tight box. Shift the eye so the
  // pupil (the shared origin) sits at the centre of the plate; the surround is
  // then free to spill above and below instead of hanging off one edge.
  const [tightX, tightY, tightW, tightH] = emblemSpec(selectedElement)
    .tightViewBox.split(" ")
    .map(Number);
  const eyeShift = {
    transform: `translate(${(((tightX + tightW / 2) / tightW) * 100).toFixed(2)}%, ${(((tightY + tightH / 2) / tightH) * 100).toFixed(2)}%)`,
  };
  const isOpen = open ?? innerOpen;

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const setOpen = (next: boolean) => {
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const handleToggle = () => setOpen(!isOpen);

  const handleSelect = (next: number) => {
    if (value === undefined) setInnerIndex(wrapIndex(items.length, next));
    onChange?.(next);
  };

  useEffect(() => {
    if (!isOpen) return;

    const close = () => {
      if (open === undefined) setInnerOpen(false);
      onOpenChange?.(false);
    };

    const onPointerDown = (event: PointerEvent) => {
      const root = rootRef.current;
      if (root && event.target instanceof Node && !root.contains(event.target)) {
        close();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      buttonRef.current?.focus();
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
    // The close callback is intentionally tied to the current controlled
    // state and open-change handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, open, onOpenChange]);

  const selectedLabel =
    ELEMENTS.find((element) => element.id === selectedElement)?.label ?? selectedElement;

  return (
    <div
      ref={rootRef}
      className={["mey-fab", inline && "mey-fab--inline", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-fab
      data-element={selectedElement}
      data-inline={inline ? "true" : undefined}
      data-open={isOpen ? "true" : undefined}
    >
      <button
        ref={buttonRef}
        type="button"
        className="mey-fab__button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-label={`${label}: ${selectedLabel}`}
        title={label}
        onClick={handleToggle}
        data-open={isOpen ? "true" : undefined}
      >
        <span className="mey-fab__eye" aria-hidden="true">
          <MeyEye element={selectedElement} fluid crop emblem={emblem} style={eyeShift} />
        </span>
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="mey-fab__panel"
          role="dialog"
          aria-modal="false"
          aria-label={carouselLabel}
        >
          <MeyAxialCarousel
            origin={null}
            elements={items}
            value={selected}
            onChange={handleSelect}
            emblem={emblem}
            label={carouselLabel}
            style={{ height: "var(--mey-fab-carousel-height, 5.5rem)" }}
          />
        </div>
      )}
    </div>
  );
}
