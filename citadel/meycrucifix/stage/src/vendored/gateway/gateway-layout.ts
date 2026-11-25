/**
 * Vendored gateway seat math — ported from `@meymatrix/ui`
 * (`src/gateway/MeyGateway.tsx`). Same seats, same spread, same tight union
 * box. Interactivity stripped (no seats-as-buttons, no hold timer); the tag
 * pair-separation runs once via ResizeObserver in `StaticGateway`.
 */
import {
  GATEWAY_ELEMENTS,
  GATEWAY_EMBLEMS,
  GATEWAY_EMBLEM_EYE_WIDTH,
  GATEWAY_SHARED_VIEW_BOX,
  type GatewayElement,
} from "./emblems";

export type { GatewayElement };
export { GATEWAY_ELEMENTS };

interface Seat {
  x: number;
  y: number;
  paint: number;
  nudge?: { dx?: number; dy?: number };
}

const GATEWAY_SEATS: Record<GatewayElement, Seat> = {
  wheel: { x: 0.5, y: -1, paint: 0, nudge: { dy: 1.5 } },
  fire: { x: -1, y: 0.5, paint: 1, nudge: { dy: 0.25 } },
  earth: { x: -1, y: 1.5, paint: 2, nudge: { dy: -0.25 } },
  air: { x: 2, y: 0.5, paint: 3, nudge: { dy: 0.25 } },
  water: { x: 2, y: 1.5, paint: 4, nudge: { dy: -0.25 } },
  cross: { x: 0, y: 0, paint: 5, nudge: { dy: 0.5 } },
  sky: { x: 1, y: 0, paint: 6, nudge: { dy: 0.5 } },
  abyss: { x: 0, y: 2, paint: 7 },
  shadow: { x: 1, y: 2, paint: 8 },
  tree: { x: 0.5, y: 3, paint: 9, nudge: { dy: -0.75 } },
  sun: { x: 0, y: 1, paint: 10, nudge: { dx: 0.2 } },
  lightning: { x: 1, y: 1, paint: 11, nudge: { dx: -0.2 } },
};

/** Paint order — outer ring first, the enthroned pair last (on top). */
export const GATEWAY_ORDER: GatewayElement[] = [...GATEWAY_ELEMENTS].sort(
  (a, b) => GATEWAY_SEATS[a].paint - GATEWAY_SEATS[b].paint,
);

const GATEWAY_X_SPACING = 1.5;
const GATEWAY_Y_SPACING = 2.22;
const GATEWAY_MID = { x: 0.5, y: 1 };

const NUDGE: Partial<Record<GatewayElement, { dx?: number; dy?: number }>> =
  Object.fromEntries(
    GATEWAY_ELEMENTS.filter((id) => GATEWAY_SEATS[id].nudge).map((id) => [
      id,
      GATEWAY_SEATS[id].nudge,
    ]),
  ) as Partial<Record<GatewayElement, { dx?: number; dy?: number }>>;

/** Row pairs whose tags collide on narrow screens. */
export const GATEWAY_TAG_PAIRS: Array<[GatewayElement, GatewayElement]> = [
  ["cross", "sky"],
  ["sun", "lightning"],
  ["abyss", "shadow"],
];
export const GATEWAY_TAG_GAP_PX = 10;

/** Spread positions — the laid-out coordinates actually rendered. */
export const GATEWAY_POSITIONS: Record<GatewayElement, { x: number; y: number }> =
  Object.fromEntries(
    GATEWAY_ELEMENTS.map((id) => {
      const seat = GATEWAY_SEATS[id];
      const nudge = NUDGE[id] ?? {};
      return [
        id,
        {
          x: GATEWAY_MID.x + (seat.x - GATEWAY_MID.x) * GATEWAY_X_SPACING + (nudge.dx ?? 0),
          y: GATEWAY_MID.y + (seat.y - GATEWAY_MID.y) * GATEWAY_Y_SPACING + (nudge.dy ?? 0),
        },
      ];
    }),
  ) as Record<GatewayElement, { x: number; y: number }>;

// Tight union box, derived from the shared spec frame — never hardcoded.
const [, , SHARED_W, SHARED_H] = GATEWAY_SHARED_VIEW_BOX.split(" ").map(Number);
const FRAME_WU = SHARED_W / GATEWAY_EMBLEM_EYE_WIDTH;
const FRAME_HU = SHARED_H / GATEWAY_EMBLEM_EYE_WIDTH;
const CXS = Object.values(GATEWAY_POSITIONS).map((p) => p.x);
const CYS = Object.values(GATEWAY_POSITIONS).map((p) => p.y);
const uhx = Math.max(GATEWAY_MID.x - Math.min(...CXS), Math.max(...CXS) - GATEWAY_MID.x);
const uhy = Math.max(GATEWAY_MID.y - Math.min(...CYS), Math.max(...CYS) - GATEWAY_MID.y);
const X0 = GATEWAY_MID.x - uhx - FRAME_WU / 2;
const X1 = GATEWAY_MID.x + uhx + FRAME_WU / 2;
// Panel crop (not kit geometry): the kit uses a quarter frame top and bottom,
// but the offline panel wants the wheel hard against the top. Bottom keeps
// the quarter frame so the hanging bottom-row tags stay inside.
const Y0 = GATEWAY_MID.y - uhy - FRAME_HU / 48;
const Y1 = GATEWAY_MID.y + uhy + FRAME_HU / 4;

/** Tight gateway box in eye units — center is the sun/lightning midpoint. */
export const GATEWAY_UNITS = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };

export const GATEWAY_ITEM_W_PCT = (FRAME_WU / (X1 - X0)) * 100;
export const GATEWAY_FRAME_ASPECT = `${SHARED_W} / ${SHARED_H}`;

// Row-aligned tag baseline: seats sharing a spread y share the row's highest
// rim; the enthroned pair lifts a further 6 points onto the ink.
const [, TAG_FRAME_Y, , TAG_FRAME_H] = GATEWAY_SHARED_VIEW_BOX.split(" ").map(Number);

function tightRimPct(element: GatewayElement, edge: "top" | "bottom"): number {
  const [, ty, , th] = GATEWAY_EMBLEMS[element].tightViewBox.split(" ").map(Number);
  return edge === "top"
    ? ((ty - TAG_FRAME_Y) / TAG_FRAME_H) * 100
    : ((TAG_FRAME_Y + TAG_FRAME_H - (ty + th)) / TAG_FRAME_H) * 100;
}

export const GATEWAY_TAG_BASELINE: Record<GatewayElement, { top: number; bottom: number }> = (() => {
  const rows = new Map<string, GatewayElement[]>();
  for (const id of GATEWAY_ORDER) {
    const key = GATEWAY_POSITIONS[id].y.toFixed(3);
    const row = rows.get(key);
    if (row) row.push(id);
    else rows.set(key, [id]);
  }
  const SUN_ROW_LIFT = 6;
  const baseline = {} as Record<GatewayElement, { top: number; bottom: number }>;
  for (const row of rows.values()) {
    const top = row.reduce((m, id) => Math.min(m, tightRimPct(id, "top")), Infinity);
    let bottom = row.reduce((m, id) => Math.max(m, tightRimPct(id, "bottom")), -Infinity);
    if (row.includes("sun") && row.includes("lightning")) bottom += SUN_ROW_LIFT;
    for (const id of row) baseline[id] = { top, bottom };
  }
  return baseline;
})();
