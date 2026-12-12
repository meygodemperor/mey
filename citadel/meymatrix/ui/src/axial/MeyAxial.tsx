
import type { CSSProperties, ReactNode } from "react";
import type { MeyCoreElement } from "../elements";
import { SHARED_VIEW_BOX, EMBLEM_EYE_WIDTH } from "../emblems";
import { MeyEye } from "../eye/MeyEye";
import { GATEWAY_X_SPACING, GATEWAY_Y_SPACING } from "../gateway/MeyGateway";

export type MeyAxialSlot =
  | "center"
  | "top"
  | "bottom"
  | "upperLeft"
  | "lowerLeft"
  | "upperRight"
  | "lowerRight";

export type MeyAxialOrigin = "sun" | "lightning";

/** Slot frame in eye-width units (1 = one eye width), origin center at origin. */
export const AXIAL_SLOTS: Record<MeyAxialSlot, { x: number; y: number }> = {
  center: { x: 0, y: 0 },
  top: { x: 0, y: -1.5 },
  bottom: { x: 0, y: 1.5 },
  upperLeft: { x: -1, y: -0.5 },
  lowerLeft: { x: -1, y: 0.5 },
  upperRight: { x: 1, y: -0.5 },
  lowerRight: { x: 1, y: 0.5 },
};

/** Which element sits each slot. Same spaces, swapped seats. */
export const AXIAL_ORIGINS: Record<MeyAxialOrigin, Record<MeyAxialSlot, MeyCoreElement>> = {
  sun: {
    center: "sun",
    top: "sky",
    bottom: "abyss",
    upperLeft: "fire",
    lowerLeft: "earth",
    upperRight: "air",
    lowerRight: "water",
  },
  lightning: {
    center: "lightning",
    top: "sky",
    bottom: "abyss",
    upperLeft: "wheel",
    lowerLeft: "cross",
    upperRight: "shadow",
    lowerRight: "tree",
  },
};

/** Paint order — outer ring first, the center last (on top). */
const AXIAL_ORDER: MeyAxialSlot[] = [
  "top",
  "upperLeft",
  "lowerLeft",
  "upperRight",
  "lowerRight",
  "bottom",
  "center",
];

/** Per-slot nudges, in eye units — applied after the uniform spread. Sky and
 * abyss sat far from the diagonals; this closes both gaps to the gateway
 * wheel rhythm. Positive y moves down. */
export const AXIAL_NUDGE: Partial<Record<MeyAxialSlot, { dx?: number; dy?: number }>> = {
  top: { dy: 1.5 },
  bottom: { dy: -1.5 },
  upperLeft: { dy: 0.25 },
  upperRight: { dy: 0.25 },
  lowerLeft: { dy: -0.25 },
  lowerRight: { dy: -0.25 },
};

/** Spread slot positions — shared rhythm with the gateway, about the center. */
export const AXIAL_POSITIONS: Record<MeyAxialSlot, { x: number; y: number }> =
  Object.fromEntries(
    Object.entries(AXIAL_SLOTS).map(([slot, p]) => {
      const nudge = AXIAL_NUDGE[slot as MeyAxialSlot] ?? {};
      return [
        slot,
        {
          x: p.x * GATEWAY_X_SPACING + (nudge.dx ?? 0),
          y: p.y * GATEWAY_Y_SPACING + (nudge.dy ?? 0),
        },
      ];
    }),
  ) as Record<MeyAxialSlot, { x: number; y: number }>;

// Tight union box, derived from the shared spec frame — never hardcoded,
// symmetrized about the origin center (the frame is fully symmetric, so the
// union already is; the expansion is a no-op guard).
const [, , SHARED_W, SHARED_H] = SHARED_VIEW_BOX.split(" ").map(Number);
const FRAME_WU = SHARED_W / EMBLEM_EYE_WIDTH;
const FRAME_HU = SHARED_H / EMBLEM_EYE_WIDTH;
const PXS = Object.values(AXIAL_POSITIONS).map((p) => p.x);
const PYS = Object.values(AXIAL_POSITIONS).map((p) => p.y);
const uhx = Math.max(0 - Math.min(...PXS), Math.max(...PXS) - 0);
const uhy = Math.max(0 - Math.min(...PYS), Math.max(...PYS) - 0);
const X0 = 0 - uhx - FRAME_WU / 2;
const X1 = 0 + uhx + FRAME_WU / 2;
const Y0 = 0 - uhy - FRAME_HU / 2;
const Y1 = 0 + uhy + FRAME_HU / 2;

/** Tight axial box in eye units — center is the origin center eye. */
export const AXIAL_UNITS = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };

/** Eye width in px for an axial viewport `widthPx` wide. */
export function axialEyeWidth(widthPx: number): number {
  return widthPx / AXIAL_UNITS.w;
}

export interface MeyAxialProps {
  /** Which origin — sun or lightning center. Default sun. */
  origin?: MeyAxialOrigin;
  /** Static marks: no follow, no blink. Default off. */
  emblem?: boolean;
  /** Axial viewport width in px; eye size derives from it. */
  width?: number;
  /** Fill the parent width instead of a fixed width. */
  fluid?: boolean;
  /** Optional tag slots per seated element. Return undefined to leave that
   * eye bare. MeyEye's own anchors keep same-row tags level by construction. */
  tags?: (element: MeyCoreElement) => {
    topTag?: ReactNode;
    bottomTag?: ReactNode;
  } | undefined;
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Called when a seat is picked. When present, seats render as buttons
   * tagged `data-axial-seat` (same hit-testing contract as the gateway). */
  onSeat?: (element: MeyCoreElement) => void;
  /** Gate which seats render as buttons when `onSeat` is present. Seats
   * returning false render bare (presentational divs) — for mandalas where
   * only some eyes are options. Default: every seat interactive. */
  seatEnabled?: (element: MeyCoreElement) => boolean;
  /** Accessible name for a seat button. Default: `Mark <element>`.
   * Mandala tab pickers pass the tab's label here. */
  seatLabel?: (element: MeyCoreElement) => string;
  /** When provided, seat buttons take tab semantics: `role="tab"`,
   * `aria-selected` from this predicate, and roving tabindex (selected
   * seat 0, the rest -1) for Arrow/Home/End navigation by the container.
   * Absent = plain buttons, no tab semantics. */
  seatSelected?: (element: MeyCoreElement) => boolean;
}

/** MeyAxial — seven eyes: origin center, sky above, abyss below, four diagonals. */
export function MeyAxial({
  origin = "sun",
  emblem = false,
  width = 444,
  fluid = false,
  tags,
  label,
  className,
  style,
  onSeat,
  seatEnabled,
  seatLabel,
  seatSelected,
}: MeyAxialProps) {
  const seating = AXIAL_ORIGINS[origin];
  const { x: bx, y: by, w: bw, h: bh } = AXIAL_UNITS;
  const itemW = (FRAME_WU / bw) * 100;
  return (
    <div
      role="group"
      aria-label={label ?? `Mey ${origin} axial`}
      className={className}
      style={{
        position: "relative",
        ...(fluid ? { width: "100%" } : { width }),
        maxWidth: "100%",
        aspectRatio: `${bw} / ${bh}`,
        ...style,
      }}
    >
      {AXIAL_ORDER.map((slot) => {
        const p = AXIAL_POSITIONS[slot];
        const element = seating[slot];
        const tagSlots = tags?.(element);
        const seatStyle = {
          position: "absolute",
          left: `${((p.x - bx) / bw) * 100}%`,
          top: `${((p.y - by) / bh) * 100}%`,
          width: `${itemW}%`,
          aspectRatio: `${SHARED_W} / ${SHARED_H}`,
          transform: "translate(-50%, -50%)",
        } as CSSProperties;
        const seatContent = (
          <MeyEye
            element={element}
            fluid
            emblem={emblem}
            topTag={tagSlots?.topTag}
            bottomTag={tagSlots?.bottomTag}
          />
        );
        const seatIsSelected = seatSelected?.(element);
        return onSeat && (!seatEnabled || seatEnabled(element)) ? (
          <button
            key={slot}
            type="button"
            data-axial-seat={element}
            aria-label={seatLabel?.(element) ?? `Mark ${element}`}
            {...(seatSelected
              ? { role: "tab", "aria-selected": !!seatIsSelected, tabIndex: seatIsSelected ? 0 : -1 }
              : {})}
            onClick={() => onSeat(element)}
            style={{
              ...seatStyle,
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              userSelect: "none",
              WebkitTouchCallout: "none",
              WebkitTapHighlightColor: "transparent",
              touchAction: "manipulation",
            }}
          >
            {seatContent}
          </button>
        ) : (
          <div key={slot} data-axial-seat={element} style={seatStyle}>
            {seatContent}
          </div>
        );
      })}
    </div>
  );
}
