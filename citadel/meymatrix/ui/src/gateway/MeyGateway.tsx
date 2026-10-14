"use client";

import type { CSSProperties } from "react";
import type { MeyCoreElement } from "../elements";
import { EMBLEMS, EMBLEM_EYE_WIDTH } from "../emblems";
import { MeyEye } from "../eye/MeyEye";
import { MeyGlyph } from "../glyphs/MeyGlyph";

/** Gateway layout in eye-width units (1 = one eye width). */
export const GATEWAY_LAYOUT: Record<MeyCoreElement, { x: number; y: number }> = {
  wheel: { x: 0.5, y: -1 },
  cross: { x: 0, y: 0 },
  sky: { x: 1, y: 0 },
  fire: { x: -1, y: 0.5 },
  sun: { x: 0, y: 1 },
  lightning: { x: 1, y: 1 },
  air: { x: 2, y: 0.5 },
  earth: { x: -1, y: 1.5 },
  water: { x: 2, y: 1.5 },
  abyss: { x: 0, y: 2 },
  shadow: { x: 1, y: 2 },
  tree: { x: 0.5, y: 3 },
};

/** Paint order — outer ring first, the center pair last (on top). Also the
 * canonical twelve-order used by the axial carousel's gateway origin. */
export const GATEWAY_ORDER: MeyCoreElement[] = [
  "wheel", "fire", "earth", "air", "water",
  "cross", "sky", "abyss", "shadow", "tree",
  "sun", "lightning",
];

/** Breathing room, in eye units — same spread method both axes, more on
 * height than width. Frame overlap stays (fine), ink clears. Scales/size. */
export const GATEWAY_X_SPACING = 1.5;
export const GATEWAY_Y_SPACING = 2.22;
const GATEWAY_MID = { x: 0.5, y: 1 };

/** Per-element nudges, in eye units — applied after the uniform spread for
 * pairs the formula leaves too loose. Wheel sat far below its row; tree
 * floats a little high. Sun/lightning draw toward the axis so the
 * enthroned pair sits closer together. Positive y moves down. */
export const GATEWAY_NUDGE: Partial<Record<MeyCoreElement, { dx?: number; dy?: number }>> = {
  wheel: { dy: 1.5 },
  tree: { dy: -0.5 },
  fire: { dy: 0.25 },
  air: { dy: 0.25 },
  earth: { dy: -0.25 },
  water: { dy: -0.25 },
  cross: { dy: 0.5 },
  sky: { dy: 0.5 },
  sun: { dx: 0.2 },
  lightning: { dx: -0.2 },
};

/** Spread positions — the laid-out coordinates actually rendered. */
export const GATEWAY_POSITIONS: Record<MeyCoreElement, { x: number; y: number }> =
  Object.fromEntries(
    Object.entries(GATEWAY_LAYOUT).map(([id, p]) => {
      const nudge = GATEWAY_NUDGE[id as MeyCoreElement] ?? {};
      return [
        id,
        {
          x: GATEWAY_MID.x + (p.x - GATEWAY_MID.x) * GATEWAY_X_SPACING + (nudge.dx ?? 0),
          y: GATEWAY_MID.y + (p.y - GATEWAY_MID.y) * GATEWAY_Y_SPACING + (nudge.dy ?? 0),
        },
      ];
    }),
  ) as Record<MeyCoreElement, { x: number; y: number }>;

// Tight union box, derived from the shared spec frame — never hardcoded.
const [, , SHARED_W, SHARED_H] = EMBLEMS.air.viewBox.split(" ").map(Number);
const FRAME_WU = SHARED_W / EMBLEM_EYE_WIDTH;
const FRAME_HU = SHARED_H / EMBLEM_EYE_WIDTH;
const CXS = Object.values(GATEWAY_POSITIONS).map((p) => p.x);
const CYS = Object.values(GATEWAY_POSITIONS).map((p) => p.y);
// Tight union, then symmetrized about the midpoint so the canvas center
// stays exactly on the sun/lightning midpoint despite asymmetric nudges.
const uhx = Math.max(GATEWAY_MID.x - Math.min(...CXS), Math.max(...CXS) - GATEWAY_MID.x);
const uhy = Math.max(GATEWAY_MID.y - Math.min(...CYS), Math.max(...CYS) - GATEWAY_MID.y);
const X0 = GATEWAY_MID.x - uhx - FRAME_WU / 2;
const X1 = GATEWAY_MID.x + uhx + FRAME_WU / 2;
const Y0 = GATEWAY_MID.y - uhy - FRAME_HU / 2;
const Y1 = GATEWAY_MID.y + uhy + FRAME_HU / 2;

/** Tight gateway box in eye units — center is the sun/lightning midpoint. */
export const GATEWAY_UNITS = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };

/** Glyph slot side, in raw layout units — the unspread grid seats
 * neighbors 1 unit apart, so the square slots clear with room. */
export const GATEWAY_GLYPH_SLOT = 0.88;

/** Glyph seats — the raw 5+2 row grid, except sun/lightning drawn
 * toward the axis so the enthroned pair sits closer together. */
export const GATEWAY_GLYPH_POSITIONS: Record<MeyCoreElement, { x: number; y: number }> = {
  ...GATEWAY_LAYOUT,
  sun: { x: 0.2, y: 1 },
  lightning: { x: 0.8, y: 1 },
};

/** Tight glyph box in raw layout units — the plain 5-row grid plus the
 * two mid rows, padded by half a slot. No spread, no nudges. */
export const GATEWAY_GLYPH_UNITS = (() => {
  const xs = Object.values(GATEWAY_LAYOUT).map((p) => p.x);
  const ys = Object.values(GATEWAY_LAYOUT).map((p) => p.y);
  const pad = GATEWAY_GLYPH_SLOT / 2;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad;
  const y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
})();

/** Eye width in px for a gateway viewport `widthPx` wide. */
export function gatewayEyeWidth(widthPx: number): number {
  return widthPx / GATEWAY_UNITS.w;
}

export interface MeyGatewayProps {
  /** Static marks: no follow, no blink. Default off. */
  emblem?: boolean;
  /** Render the hand-drawn glyphs instead of eyes — same twelve seats. */
  glyph?: boolean;
  /** Gateway viewport width in px; eye size derives from it. */
  width?: number;
  /** Fill the parent width instead of a fixed width. */
  fluid?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** MeyGateway — the twelve eyes in mandala origination, or the twelve
 * glyphs in the same seats with the glyph flag. */
export function MeyGateway({
  emblem = false,
  glyph = false,
  width = 444,
  fluid = false,
  label,
  className,
  style,
}: MeyGatewayProps) {
  const { x: bx, y: by, w: bw, h: bh } = glyph ? GATEWAY_GLYPH_UNITS : GATEWAY_UNITS;
  const itemW = ((glyph ? GATEWAY_GLYPH_SLOT : FRAME_WU) / bw) * 100;
  return (
    <div
      role="group"
      aria-label={label ?? "Mey gateway"}
      className={className}
      style={{
        position: "relative",
        ...(fluid ? { width: "100%" } : { width }),
        maxWidth: "100%",
        aspectRatio: `${bw} / ${bh}`,
        ...style,
      }}
    >
      {GATEWAY_ORDER.map((element) => {
        const p = glyph ? GATEWAY_GLYPH_POSITIONS[element] : GATEWAY_POSITIONS[element];
        return (
          <div
            key={element}
            style={{
              position: "absolute",
              left: `${((p.x - bx) / bw) * 100}%`,
              top: `${((p.y - by) / bh) * 100}%`,
              width: `${itemW}%`,
              aspectRatio: glyph ? "1 / 1" : `${SHARED_W} / ${SHARED_H}`,
              transform: "translate(-50%, -50%)",
            }}
          >
            {glyph ? (
              <MeyGlyph element={element} fluid />
            ) : (
              <MeyEye element={element} fluid emblem={emblem} />
            )}
          </div>
        );
      })}
    </div>
  );
}
