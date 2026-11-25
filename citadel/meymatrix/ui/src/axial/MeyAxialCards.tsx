"use client";

import type { CSSProperties, ReactNode } from "react";
import type { MeyCoreElement } from "../elements";
import { SHARED_VIEW_BOX, EMBLEM_EYE_WIDTH } from "../emblems";
import {
  AXIAL_ORIGINS,
  AXIAL_POSITIONS,
  AXIAL_UNITS,
  type MeyAxialOrigin,
  type MeyAxialSlot,
} from "./MeyAxial";

/** Paint order — outer ring first, the centre last (on top). */
const CARD_ORDER: MeyAxialSlot[] = [
  "top",
  "upperLeft",
  "lowerLeft",
  "upperRight",
  "lowerRight",
  "bottom",
  "center",
];

export interface MeyAxialCardsProps {
  /** Which seating — sun or lightning centre. Default sun. */
  origin?: MeyAxialOrigin;
  /** Render the card for a slot's element. */
  renderCard: (element: MeyCoreElement, slot: MeyAxialSlot) => ReactNode;
  /** Card width as a fraction of the slot cell — kept under ~0.6 so cards
   * clear each other on the axial rhythm. */
  cardScale?: number;
  /** Axial viewport width in px. */
  width?: number;
  /** Fill the parent width instead of a fixed width. */
  fluid?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyAxialCards — the axial seating, filled with cards. Same geometry and
 * rhythm as `MeyAxial` (centre + top/bottom + four diagonals), but each slot
 * renders an arbitrary node via `renderCard(element, slot)` instead of an eye.
 * The MeyAgency holdings use the **sun** seating.
 */
export function MeyAxialCards({
  origin = "sun",
  renderCard,
  cardScale = 0.58,
  width = 640,
  fluid = false,
  label,
  className,
  style,
}: MeyAxialCardsProps) {
  const seating = AXIAL_ORIGINS[origin];
  const { x: bx, y: by, w: bw, h: bh } = AXIAL_UNITS;
  const [, , SHARED_W] = SHARED_VIEW_BOX.split(" ").map(Number);
  const FRAME_WU = SHARED_W / EMBLEM_EYE_WIDTH;
  const itemW = (FRAME_WU / bw) * 100 * cardScale;

  return (
    <div
      role="group"
      aria-label={label ?? `Mey ${origin} axial cards`}
      className={className}
      style={{
        position: "relative",
        ...(fluid ? { width: "100%" } : { width }),
        maxWidth: "100%",
        aspectRatio: `${bw} / ${bh}`,
        ...style,
      }}
    >
      {CARD_ORDER.map((slot) => {
        const p = AXIAL_POSITIONS[slot];
        const element = seating[slot];
        return (
          <div
            key={slot}
            style={{
              position: "absolute",
              left: `${((p.x - bx) / bw) * 100}%`,
              top: `${((p.y - by) / bh) * 100}%`,
              width: `${itemW}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            {renderCard(element, slot)}
          </div>
        );
      })}
    </div>
  );
}
