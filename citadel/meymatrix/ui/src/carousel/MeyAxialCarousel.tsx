"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { MeyCoreElement } from "../elements";
import { AXIAL_ORIGINS, type MeyAxialOrigin, type MeyAxialSlot } from "../axial/MeyAxial";
import { GATEWAY_ORDER } from "../gateway/MeyGateway";
import { MeyEye } from "../eye/MeyEye";

export type MeyAxialCarouselOrigin = MeyAxialOrigin | "gateway" | null;

/** Ring order — center enthroned first, then clockwise from the top. */
const RING_ORDER: MeyAxialSlot[] = [
  "center",
  "top",
  "upperRight",
  "lowerRight",
  "bottom",
  "lowerLeft",
  "upperLeft",
];

export interface ResolveCarouselElementsArgs {
  origin?: MeyAxialCarouselOrigin;
  elements?: MeyCoreElement[];
}

/** Preset origin → its seven seated elements in ring order. Explicit
 * elements always win; null origin without elements throws. */
export function resolveCarouselElements(
  { origin = "sun", elements }: ResolveCarouselElementsArgs,
  component = "MeyAxialCarousel",
): MeyCoreElement[] {
  if (elements !== undefined) return elements;
  if (origin === null) {
    throw new Error(`${component}: origin is null — pass the elements prop.`);
  }
  if (origin === "gateway") return [...GATEWAY_ORDER];
  const seating = AXIAL_ORIGINS[origin];
  return RING_ORDER.map((slot) => seating[slot]);
}

/** Shortest wrapped distance of each index from selected: slots for n items.
 * Always within ±floor(n/2); callers hide |slot| > 3. */
export function carouselSlots(count: number, selected: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    let d = (((i - selected) % count) + count) % count;
    if (d > count / 2) d -= count;
    out.push(d);
  }
  return out;
}

/** Wrap any index into range. */
export function wrapIndex(count: number, index: number): number {
  return (((index % count) % count) + count) % count;
}

/** Indices that must teleport (not glide) on a move: continuous slot leaves
 * the visible window on one side and re-enters wrapped on the other.
 * Everyone else glides, however far. */
export function teleportJumps(
  count: number,
  curSlots: number[],
  next: number,
  selected: number,
): Set<number> {
  let d = wrapIndex(count, next) - selected;
  if (d > count / 2) d -= count;
  if (d < -count / 2) d += count;
  const ns = carouselSlots(count, wrapIndex(count, next));
  const jumped = new Set<number>();
  for (let i = 0; i < count; i++) {
    const cont = curSlots[i] - d;
    const s = ns[i];
    const signFlip = (cont > 0 && s < 0) || (cont < 0 && s > 0);
    if (signFlip && Math.abs(cont) > 3) jumped.add(i);
  }
  return jumped;
}

const SELECTED_SCALE = 2.2;
const SIDE_SCALE = 0.8;
const SELECTED_OPACITY = 1;
const SIDE_OPACITY = 0.65;
/** Extra gap (percent of cell) flanking the center slot. Applied to every
 * nonzero slot, so side pitch stays perfectly uniform and only the center
 * gaps widen. */
const CENTER_GAP_PCT = 30;
/** One slot per tick, tick == transition length: chained linear segments run
 * at constant velocity with no pulsing. */
const TICK_MS = 160;

export interface MeyAxialCarouselProps {
  /** Preset seating, or null for an explicit element list. Default sun. */
  origin?: MeyAxialCarouselOrigin;
  /** Explicit eyes. Required when origin is null; overrides presets otherwise. */
  elements?: MeyCoreElement[];
  /** Controlled selection. */
  value?: number;
  /** Uncontrolled initial selection. Default 0 (the enthroned center). */
  defaultValue?: number;
  onChange?: (index: number) => void;
  /** Optional tag slots per eye — keyed by element and index. Rendered on
   * the eye inside the scaled wrapper, so tags scale with the eye. */
  tags?: (
    element: MeyCoreElement,
    index: number,
  ) => { topTag?: ReactNode; bottomTag?: ReactNode } | undefined;
  /** Static marks: no follow, no blink. Default off. */
  emblem?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** MeyAxialCarousel — axial eyes on a ring. Selected enthroned center,
 * flanks gliding through symmetric slots, wrapping infinitely. */
export function MeyAxialCarousel({
  origin,
  elements: elementsProp,
  value,
  defaultValue = 0,
  onChange,
  tags,
  emblem = false,
  label,
  className,
  style,
}: MeyAxialCarouselProps) {
  const items = resolveCarouselElements({ origin, elements: elementsProp });
  const n = items.length;
  const [internal, setInternal] = useState(defaultValue);
  const selected = wrapIndex(n, value ?? internal);
  const slots = carouselSlots(n, selected);
  const slotsRef = useRef<number[]>(slots);
  slotsRef.current = slots;
  // Wrap jumpers teleport instead of gliding across the track: rendered one
  // commit with no transition at opacity 0, then restored to fade in.
  const [snapIds, setSnapIds] = useState<ReadonlySet<number> | null>(null);
  // Multi-slot scroll destination — center styling follows the target, so
  // intermediates glide through without ballooning.
  const targetRef = useRef<number | null>(null);
  const stepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearSteps = () => {
    if (stepTimer.current) {
      clearTimeout(stepTimer.current);
      stepTimer.current = null;
    }
  };
  useEffect(() => clearSteps, []);
  const applyIndex = (next: number) => {
    const jumped = teleportJumps(n, slotsRef.current, next, selected);
    setSnapIds(jumped.size > 0 ? jumped : null);
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };
  // Distant selections step slot-by-slot on a fixed tick; each tick's linear
  // transition exactly fills its interval, so chained segments hold constant
  // velocity with no pulsing.
  const selectIndex = (target: number) => {
    clearSteps();
    const t = wrapIndex(n, target);
    let d = t - selected;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    if (Math.abs(d) <= 1) {
      targetRef.current = null;
      applyIndex(t);
      return;
    }
    const dir = d > 0 ? 1 : -1;
    const total = Math.abs(d);
    let k = 0;
    targetRef.current = t;
    const tick = () => {
      k += 1;
      applyIndex(wrapIndex(n, selected + dir * k));
      if (k < total) {
        stepTimer.current = setTimeout(tick, TICK_MS);
      } else {
        stepTimer.current = null;
        targetRef.current = null;
      }
    };
    stepTimer.current = setTimeout(tick, 0);
  };
  const go = (dir: 1 | -1) => selectIndex(wrapIndex(n, selected + dir));
  useEffect(() => {
    if (!snapIds) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setSnapIds(null));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [snapIds, selected]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  };

  // Container height fits the enthroned eye: centerPupil eyes are square
  // boxes, so enthroned height = slot width (track 88% / 7) × side
  // padding (76%) × selected scale, +6% breathing — no redundant space
  // above or below it, and the eye is never clipped. An explicit caller
  // height still wins via ...style.
  const enthronedHeightFrac = (0.88 / 7) * 0.76 * SELECTED_SCALE * 1.06;

  return (
    <div
      role="region"
      aria-label={label ?? "Mey axial carousel"}
      tabIndex={0}
      onKeyDown={onKey}
      className={className}
      style={{
        position: "relative",
        // Aspect-fit only when the caller gave no explicit height (with
        // both, aspect-ratio would derive a bogus width from the height).
        ...(style?.height ? {} : { aspectRatio: `1 / ${enthronedHeightFrac.toFixed(4)}` }),
        overflow: "visible",
        outline: "none",
        ...style,
      }}
    >
      <span className="sr-only" aria-live="polite">
        {items[selected]}
      </span>
      {/* Inset track — guarantees side padding at both rails so edge eyes
          never clip, whatever the slot geometry does. */}
      <div style={{ position: "relative", height: "100%", margin: "0 6%" }}>
      {items.map((element, i) => {
        const slot = slots[i];
        const a = Math.abs(slot);
        const hidden = a > 3;
        // Center styling follows the scroll destination so intermediates
        // glide through at side size.
        const featured = targetRef.current ?? selected;
        const chosen = i === featured;
        const snapping = snapIds?.has(i) ?? false;
        const gutter = slot === 0 ? 0 : Math.sign(slot) * CENTER_GAP_PCT;
        const tagSlots = tags?.(element, i);
        return (
          <div
            key={element}
            onClick={() => selectIndex(i)}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: `${100 / 7}%`,
              transform: `translate(-50%, -50%) translateX(${slot * 100}%) translateX(${gutter}%)`,
              transition: snapping ? "none" : `transform ${TICK_MS}ms linear`,
              zIndex: chosen ? 10 : 10 - Math.min(a, 3),
              cursor: hidden || chosen ? "default" : "pointer",
              pointerEvents: hidden ? "none" : "auto",
            }}
          >
            <div
              aria-hidden={hidden || !chosen}
              style={{
                padding: "0 12%",
                transform: `scale(${chosen ? SELECTED_SCALE : SIDE_SCALE})`,
                opacity: snapping ? 0 : hidden ? 0 : chosen ? SELECTED_OPACITY : SIDE_OPACITY,
                transition: snapping ? "none" : "transform 0.5s ease, opacity 0.5s ease",
                pointerEvents: "none",
              }}
            >
              <MeyEye
                element={element}
                fluid
                crop
                centerPupil
                emblem={emblem}
                topTag={tagSlots?.topTag}
                bottomTag={tagSlots?.bottomTag}
              />
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}
