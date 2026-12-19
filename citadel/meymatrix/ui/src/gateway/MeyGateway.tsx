"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { SHARED_VIEW_BOX, EMBLEM_EYE_WIDTH, emblemSpec } from "../emblems";
import type { MeyCoreElement } from "../elements";
import { MeyEye } from "../eye/MeyEye";
import { MeyGlyph } from "../glyphs/MeyGlyph";
import {
  GATEWAY_SEATS,
  GATEWAY_ELEMENTS,
  GATEWAY_ORDER,
  type MeyGatewayElement,
  type MeyGatewaySeat,
} from "./elements";

// The raw element data lives in `./elements` — server-safe. Re-exported here
// so every existing client import keeps working unchanged.
export {
  GATEWAY_SEATS,
  GATEWAY_SEATLESS,
  GATEWAY_ELEMENTS,
  GATEWAY_ORDER,
  type MeyGatewayElement,
  type MeyGatewaySeat,
} from "./elements";

/** Seat lookup widened to the full seat shape (optional fields present). */
const seatOf = (id: MeyGatewayElement): MeyGatewaySeat => GATEWAY_SEATS[id];

/** Raw seats in eye-width units (1 = one eye width). */
export const GATEWAY_LAYOUT: Record<MeyGatewayElement, { x: number; y: number }> =
  Object.fromEntries(
    GATEWAY_ELEMENTS.map((id) => [id, { x: GATEWAY_SEATS[id].x, y: GATEWAY_SEATS[id].y }]),
  ) as Record<MeyGatewayElement, { x: number; y: number }>;

/** Breathing room, in eye units — same spread method both axes, more on
 * height than width. Frame overlap stays (fine), ink clears. Scales/size. */
export const GATEWAY_X_SPACING = 1.5;
export const GATEWAY_Y_SPACING = 2.22;
const GATEWAY_MID = { x: 0.5, y: 1 };

/** Per-element nudges, in eye units — derived from the seats. Wheel sat far
 * below its row; tree floats a little high. Sun/lightning draw toward the
 * axis so the enthroned pair sits closer together. */
export const GATEWAY_NUDGE: Partial<Record<MeyGatewayElement, { dx?: number; dy?: number }>> =
  Object.fromEntries(
    GATEWAY_ELEMENTS.filter((id) => seatOf(id).nudge).map((id) => [
      id,
      seatOf(id).nudge,
    ]),
  ) as Partial<Record<MeyGatewayElement, { dx?: number; dy?: number }>>;

/** Row pairs whose tags collide on narrow screens - measured apart at
 * render so each pair keeps a 10px gap with minimal drift from center.
 * Wide pairs (fire/air, earth/water) never collide and stay untouched. */
const GATEWAY_TAG_PAIRS: Array<[MeyGatewayElement, MeyGatewayElement]> = [
  ["cross", "sky"],
  ["sun", "lightning"],
  ["abyss", "shadow"],
];
const GATEWAY_TAG_GAP_PX = 10;
/** Long-press delay before a hold toggles instead of opening. */
const GATEWAY_HOLD_MS = 555;

/** Spread positions - the laid-out coordinates actually rendered. */
export const GATEWAY_POSITIONS: Record<MeyGatewayElement, { x: number; y: number }> =
  Object.fromEntries(
    GATEWAY_ELEMENTS.map((id) => {
      const seat = seatOf(id);
      const nudge = GATEWAY_NUDGE[id] ?? {};
      return [
        id,
        {
          x: GATEWAY_MID.x + (seat.x - GATEWAY_MID.x) * GATEWAY_X_SPACING + (nudge.dx ?? 0),
          y: GATEWAY_MID.y + (seat.y - GATEWAY_MID.y) * GATEWAY_Y_SPACING + (nudge.dy ?? 0),
        },
      ];
    }),
  ) as Record<MeyGatewayElement, { x: number; y: number }>;

// Tight union, derived from each emblem's own ink — never hardcoded.
// Containers are mostly empty frame, so centering the box on container rims
// stacks dead space above the wheel and below the tree; the ink is what the
// eye sees, so the box hugs the ink instead. Each tight box maps through its
// element's own viewBox with meet-fit letterboxing, plus a tag-clearance pad.
const [, , SHARED_W, SHARED_H] = SHARED_VIEW_BOX.split(" ").map(Number);
const FRAME_WU = SHARED_W / EMBLEM_EYE_WIDTH;
const FRAME_HU = SHARED_H / EMBLEM_EYE_WIDTH;
function tightBoxUnits(id: MeyCoreElement, p: { x: number; y: number }): { x0: number; y0: number; x1: number; y1: number } {
  const spec = emblemSpec(id);
  const [vx, vy, vw, vh] = spec.viewBox.split(" ").map(Number);
  const [tx, ty, tw, th] = spec.tightViewBox.split(" ").map(Number);
  const s = Math.min(FRAME_WU / vw, FRAME_HU / vh);
  const ox = (FRAME_WU - vw * s) / 2;
  const oy = (FRAME_HU - vh * s) / 2;
  return {
    x0: p.x - FRAME_WU / 2 + ox + (tx - vx) * s,
    x1: p.x - FRAME_WU / 2 + ox + (tx + tw - vx) * s,
    y0: p.y - FRAME_HU / 2 + oy + (ty - vy) * s,
    y1: p.y - FRAME_HU / 2 + oy + (ty + th - vy) * s,
  };
}
const TIGHT_BOXES = GATEWAY_ELEMENTS.map((id) => tightBoxUnits(id, GATEWAY_POSITIONS[id]));
// Tag clearance past the ink — bottom tags straddle the white's rim, top
// tags ride the tight rim; the pad keeps the plates on the canvas.
const GATEWAY_INK_PAD = 0.15;
const inkX0 = Math.min(...TIGHT_BOXES.map((b) => b.x0));
const inkX1 = Math.max(...TIGHT_BOXES.map((b) => b.x1));
const inkY0 = Math.min(...TIGHT_BOXES.map((b) => b.y0));
const inkY1 = Math.max(...TIGHT_BOXES.map((b) => b.y1));
// Center the seats' midpoint on X: mirror the farther ink extreme so the
// wheel pole and the whole mandala sit on the canvas center instead of
// drifting toward the heavier surround. Y still hugs the ink — the tree
// runs heavier below than the wheel does above, and mirroring that would
// re-stack the dead space this box exists to remove. The sun/lightning
// midpoint stays the seats' midpoint; the canvas just hugs the ink.
const inkHalfX = Math.max(GATEWAY_MID.x - inkX0, inkX1 - GATEWAY_MID.x);
const X0 = GATEWAY_MID.x - inkHalfX - GATEWAY_INK_PAD;
const X1 = GATEWAY_MID.x + inkHalfX + GATEWAY_INK_PAD;
const Y0 = inkY0 - GATEWAY_INK_PAD;
const Y1 = inkY1 + GATEWAY_INK_PAD;

/** Tight gateway box in eye units — center is the sun/lightning midpoint. */
export const GATEWAY_UNITS = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };

/** Glyph slot side, in raw layout units — the unspread grid seats
 * neighbors 1 unit apart, so the square slots clear with room. */
export const GATEWAY_GLYPH_SLOT = 0.88;

/** Glyph seats — derived from the seats, with per-seat glyph overrides. */
export const GATEWAY_GLYPH_POSITIONS: Record<MeyGatewayElement, { x: number; y: number }> =
  Object.fromEntries(
    GATEWAY_ELEMENTS.map((id) => {
      const seat = seatOf(id);
      return [id, seat.glyph ?? { x: seat.x, y: seat.y }];
    }),
  ) as Record<MeyGatewayElement, { x: number; y: number }>;

/** Tight glyph box in raw layout units — the plain 5-row grid plus the
 * two mid rows, padded by half a slot. No spread, no nudges. */
export const GATEWAY_GLYPH_UNITS = (() => {
  const xs = Object.values(GATEWAY_GLYPH_POSITIONS).map((p) => p.x);
  const ys = Object.values(GATEWAY_GLYPH_POSITIONS).map((p) => p.y);
  const pad = GATEWAY_GLYPH_SLOT / 2;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad;
  const y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
})();

/** Eye width in px for a gateway viewport `widthPx` wide. */
export function gatewayEyeWidth(widthPx: number): number {
  return widthPx / GATEWAY_UNITS.w;
}

// Row-aligned tag baseline. Tag slots anchor to each eye's own tight-box rim
// and rims differ per element, so same-row seats (sun/lightning, earth/water,
// abyss/shadow) would misalign by up to ~12% of eye height. Seats sharing a
// spread y form a row; every tagged eye in a row shares the row's highest
// rim, so same-row tags sit level with the tallest seat — Inspiration rises
// to Trial's line, never the reverse. The enthroned pair lifts a further 6
// points onto the ink. Solo seats keep their own rim. Applied only when a `tags` slot is present — MeyEye's own anchoring is untouched.
const [, TAG_FRAME_Y, , TAG_FRAME_H] = SHARED_VIEW_BOX.split(" ").map(Number);
function tightRimPct(element: MeyCoreElement, edge: "top" | "bottom"): number {
  const [, ty, , th] = emblemSpec(element).tightViewBox.split(" ").map(Number);
  return edge === "top"
    ? ((ty - TAG_FRAME_Y) / TAG_FRAME_H) * 100
    : ((TAG_FRAME_Y + TAG_FRAME_H - (ty + th)) / TAG_FRAME_H) * 100;
}
const GATEWAY_TAG_BASELINE: Record<MeyGatewayElement, { top: number; bottom: number }> = (() => {
  const rows = new Map<string, MeyGatewayElement[]>();
  for (const id of GATEWAY_ORDER) {
    const key = GATEWAY_POSITIONS[id].y.toFixed(3);
    const row = rows.get(key);
    if (row) row.push(id);
    else rows.set(key, [id]);
  }
  // The enthroned pair's plates ride higher onto the ink than the row's
  // highest rim — Trial and Inspiration sit up on the rays.
  const SUN_ROW_LIFT = 6;
  const baseline = {} as Record<MeyGatewayElement, { top: number; bottom: number }>;
  for (const row of rows.values()) {
    const top = row.reduce((m, id) => Math.min(m, tightRimPct(id, "top")), Infinity);
    let bottom = row.reduce((m, id) => Math.max(m, tightRimPct(id, "bottom")), -Infinity);
    if (row.includes("sun") && row.includes("lightning")) bottom += SUN_ROW_LIFT;
    for (const id of row) baseline[id] = { top, bottom };
  }
  return baseline;
})();

/** Extended mode — the way seat. The twelve never move: the canvas grows
 * one row under the tree and the way eye seats in it, on the wheel/tree
 * axis. Eye mode only — glyph mode ignores `extended`. */
/** Center-to-center step from the tree down to the way seat — the same step
 * the abyss/shadow row takes down to the tree. */
export const GATEWAY_WAY_GAP =
  GATEWAY_POSITIONS.tree.y - GATEWAY_POSITIONS.abyss.y;
/** The way seat's spread position (extended mode) — one row-step below the
 * tree, centered on the axis. */
export const GATEWAY_WAY_POSITION = {
  x: 0.5,
  y: GATEWAY_POSITIONS.tree.y + GATEWAY_WAY_GAP,
};
/** The extended canvas: the twelve's box grown down to the way eye's ink
 * plus the usual pad. Same width, same top — the twelve keep their place. */
export const GATEWAY_EXTENDED_UNITS = (() => {
  const y1 = tightBoxUnits("way", GATEWAY_WAY_POSITION).y1 + GATEWAY_INK_PAD;
  return { ...GATEWAY_UNITS, h: y1 - GATEWAY_UNITS.y };
})();
/** The way seat's tag baseline — a solo row, no lift. The bottom tag rides
 * just under the EYE itself (the master eye path's bottom edge, nudged a
 * little further down so the plate clears the eye), not under the torii
 * pillars the tight rim would give (owner). */
const EYE_WHITE_BOTTOM = 58.963;
const WAY_TAG_DROP = 22;
const GATEWAY_WAY_BASELINE = {
  top: tightRimPct("way", "top"),
  bottom:
    ((TAG_FRAME_Y + TAG_FRAME_H - (EYE_WHITE_BOTTOM + WAY_TAG_DROP)) /
      TAG_FRAME_H) *
    100,
};

export interface MeyGatewayProps {
  /** Static marks: no follow, no blink. Default off. */
  emblem?: boolean;
  /** Render the hand-drawn glyphs instead of eyes — same seats. */
  glyph?: boolean;
  /** Gateway viewport width in px; eye size derives from it. */
  width?: number;
  /** Fill the parent width instead of a fixed width. */
  fluid?: boolean;
  /** Optional tag slots per seat. Return undefined to leave that eye bare.
   * Eye mode only — glyph mode ignores tags. Seats sharing a row render
   * their tags on one baseline — the row's highest rim — so same-row tags
   * sit level. The three tight pairs (cross/sky, sun/lightning,
   * abyss/shadow) are measured at render and eased apart only as far as a
   * 10px gap needs — everywhere else tags stay exactly centered. */
  tags?: (element: MeyGatewayElement) => {
    topTag?: ReactNode;
    bottomTag?: ReactNode;
  } | undefined;
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Called when a seat is picked. When present, seats render as buttons. */
  onSeat?: (element: MeyGatewayElement) => void;
  /** Called on long-press instead of `onSeat` — no dialog, direct action. */
  onSeatHold?: (element: MeyGatewayElement) => void;
  /** Gate which seats render as buttons when `onSeat`/`onSeatHold` is
   * present. Seats returning false render bare (presentational divs) — for
   * mandalas where only some eyes are options. Default: every seat
   * interactive. */
  seatEnabled?: (element: MeyGatewayElement) => boolean;
  /** Accessible name for a seat button. Default: `Mark <element>`.
   * Mandala tab pickers pass the tab's label here. */
  seatLabel?: (element: MeyGatewayElement) => string;
  /** When provided, seat buttons take tab semantics: `role="tab"`,
   * `aria-selected` from this predicate, and roving tabindex (selected
   * seat 0, the rest -1) for Arrow/Home/End navigation by the container.
   * Absent = plain buttons, no tab semantics. */
  seatSelected?: (element: MeyGatewayElement) => boolean;
  /** Extended: seat the way eye as a thirteenth below the tree — the gate
   * map. Eye mode only; default off, the twelve render exactly as before. */
  extended?: boolean;
  /** Bottom tag on the way seat (extended only). */
  wayTag?: ReactNode;
  /** Accessible name for the way seat. Default: "The way". */
  wayLabel?: string;
  /** Way seat tap. Present (or `onWayHold`) renders the seat as a button. */
  onWay?: () => void;
  /** Way seat long-press — direct action, no dialog. */
  onWayHold?: () => void;
}

/** MeyGateway — the seated eyes in mandala origination, or the same seats as
 * hand-drawn glyphs with the glyph flag. */
export function MeyGateway({
  emblem = false,
  glyph = false,
  width = 444,
  fluid = false,
  tags,
  label,
  className,
  style,
  onSeat,
  onSeatHold,
  seatEnabled,
  seatLabel,
  seatSelected,
  extended = false,
  wayTag,
  wayLabel,
  onWay,
  onWayHold,
}: MeyGatewayProps) {
  // Extended grows the canvas only: the twelve keep their exact raw
  // coordinates (same layout, taller box), and the way eye takes the new
  // band under the tree. Glyph mode ignores `extended`.
  const { x: bx, y: by, w: bw, h: bh } = glyph
    ? GATEWAY_GLYPH_UNITS
    : extended
      ? GATEWAY_EXTENDED_UNITS
      : GATEWAY_UNITS;
  const itemW = ((glyph ? GATEWAY_GLYPH_SLOT : FRAME_WU) / bw) * 100;
  const rootRef = useRef<HTMLDivElement>(null);
  // Single active press — one finger, one timer. A hold fires `onSeatHold`
  // and swallows the click that follows; a tap falls through to `onSeat`.
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heldRef = useRef(false);
  const cancelHold = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  // Pair separation - reset to centered, measure the true overlap, then ease
  // each pair apart only as far as the 10px gap needs. Re-runs on resize and
  // once webfonts land (label widths change under the tags).
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || glyph || !tags) return;
    const pairs: Array<{ leftSeat: HTMLElement; rightSeat: HTMLElement; left: HTMLElement; right: HTMLElement }> = [];
    for (const [leftId, rightId] of GATEWAY_TAG_PAIRS) {
      const leftSeat = root.querySelector(`[data-gateway-seat="${leftId}"]`);
      const rightSeat = root.querySelector(`[data-gateway-seat="${rightId}"]`);
      if (!(leftSeat instanceof HTMLElement) || !(rightSeat instanceof HTMLElement)) continue;
      const leftTag =
        leftSeat.querySelector(".mey-eye__tag--bottom") ??
        leftSeat.querySelector(".mey-eye__tag--top");
      const rightTag =
        rightSeat.querySelector(".mey-eye__tag--bottom") ??
        rightSeat.querySelector(".mey-eye__tag--top");
      if (!(leftTag instanceof HTMLElement) || !(rightTag instanceof HTMLElement)) continue;
      pairs.push({ leftSeat, rightSeat, left: leftTag, right: rightTag });
    }
    const separate = () => {
      // Zero first so every pass measures true positions, never its own shift.
      for (const { leftSeat, rightSeat } of pairs) {
        leftSeat.style.setProperty("--eye-tag-shift", "0px");
        rightSeat.style.setProperty("--eye-tag-shift", "0px");
      }
      for (const { leftSeat, rightSeat, left, right } of pairs) {
        const lr = left.getBoundingClientRect();
        const rr = right.getBoundingClientRect();
        const shift = Math.max(0, (lr.right - rr.left + GATEWAY_TAG_GAP_PX) / 2);
        leftSeat.style.setProperty("--eye-tag-shift", `${-shift}px`);
        rightSeat.style.setProperty("--eye-tag-shift", `${shift}px`);
      }
    };
    separate();
    const ro = new ResizeObserver(separate);
    ro.observe(root);
    for (const { left, right } of pairs) {
      ro.observe(left);
      ro.observe(right);
    }
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    let cancelled = false;
    fonts?.ready.then(() => {
      if (!cancelled) separate();
    });
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [tags, glyph, width, fluid]);

  // The way seat — extended, eye mode. Same contract as the twelve: tap
  // fires `onWay`, hold fires `onWayHold` (a hold swallows the click);
  // bare presentational div when neither handler is present.
  const waySeat = (() => {
    if (glyph || !extended) return null;
    const p = GATEWAY_WAY_POSITION;
    const seatStyle: CSSProperties = {
      position: "absolute",
      left: `${((p.x - bx) / bw) * 100}%`,
      top: `${((p.y - by) / bh) * 100}%`,
      width: `${itemW}%`,
      aspectRatio: `${SHARED_W} / ${SHARED_H}`,
      translate: "-50% -50%",
    };
    const eye = (
      <MeyEye
        element="way"
        fluid
        emblem={emblem}
        bottomTag={wayTag}
        style={
          wayTag
            ? ({
                "--eye-tag-top": `${GATEWAY_WAY_BASELINE.top}%`,
                "--eye-tag-bottom": `${GATEWAY_WAY_BASELINE.bottom}%`,
              } as CSSProperties)
            : undefined
        }
      />
    );
    if (!(onWay || onWayHold)) {
      return (
        <div key="way" data-gateway-seat="way" style={seatStyle}>
          {eye}
        </div>
      );
    }
    return (
      <button
        key="way"
        type="button"
        data-gateway-seat="way"
        aria-label={wayLabel ?? "The way"}
        onPointerDown={() => {
          heldRef.current = false;
          cancelHold();
          if (!onWayHold) return;
          holdTimer.current = setTimeout(() => {
            heldRef.current = true;
            holdTimer.current = null;
            onWayHold();
          }, GATEWAY_HOLD_MS);
        }}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => {
          if (onWayHold) e.preventDefault();
        }}
        onClick={() => {
          if (heldRef.current) {
            heldRef.current = false;
            return;
          }
          onWay?.();
        }}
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
        {eye}
      </button>
    );
  })();

  return (
    <div
      role="group"
      aria-label={label ?? "Mey gateway"}
      className={className}
      ref={rootRef}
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
        const tagSlots = tags?.(element);
        const baseline = GATEWAY_TAG_BASELINE[element];
        const seatStyle = {
          position: "absolute",
          left: `${((p.x - bx) / bw) * 100}%`,
          top: `${((p.y - by) / bh) * 100}%`,
          width: `${itemW}%`,
          aspectRatio: glyph ? "1 / 1" : `${SHARED_W} / ${SHARED_H}`,
          // `translate`, not `transform`: identical centering. Note both form
          // a stacking context, so each seat paints atomically in DOM order —
          // a tag overflowing its own seat into a later-painted neighbor can
          // never win hit-testing by itself (see the tag-first retarget below).
          translate: "-50% -50%",
        } as CSSProperties;
        const seatContent = (
          <>
            {glyph ? (
              <MeyGlyph element={element} fluid />
            ) : (
              <MeyEye
                element={element}
                fluid
                emblem={emblem}
                topTag={tagSlots?.topTag}
                bottomTag={tagSlots?.bottomTag}
                style={
                  tagSlots
                    ? ({
                        "--eye-tag-top": `${baseline.top}%`,
                        "--eye-tag-bottom": `${baseline.bottom}%`,
                      } as CSSProperties)
                    : undefined
                }
              />
            )}
          </>
        );
        const seatIsSelected = seatSelected?.(element);
        return (onSeat || onSeatHold) && (!seatEnabled || seatEnabled(element)) ? (
          <button
            key={element}
            type="button"
            data-gateway-seat={element}
            aria-label={seatLabel?.(element) ?? `Mark ${element}`}
            {...(seatSelected
              ? { role: "tab", "aria-selected": !!seatIsSelected, tabIndex: seatIsSelected ? 0 : -1 }
              : {})}
            onPointerDown={() => {
              heldRef.current = false;
              cancelHold();
              if (!onSeatHold) return;
              holdTimer.current = setTimeout(() => {
                heldRef.current = true;
                holdTimer.current = null;
                onSeatHold(element);
              }, GATEWAY_HOLD_MS);
            }}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onContextMenu={(e) => {
              if (onSeatHold) e.preventDefault();
            }}
            onClick={() => {
              if (heldRef.current) {
                heldRef.current = false;
                return;
              }
              onSeat?.(element);
            }}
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
          <div key={element} data-gateway-seat={element} style={seatStyle}>
            {seatContent}
          </div>
        );
      })}
      {waySeat}
    </div>
  );
}
