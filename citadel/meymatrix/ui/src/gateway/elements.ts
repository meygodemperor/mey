/**
 * The gateway's raw element data — server-safe on purpose. No "use client":
 * server bundles (MeyAvatar MCP today) import the element vocabulary from
 * here, while the client component re-exports it for the browser. One source
 * of truth, two consumers.
 */
import type { MeyCoreElement } from "../elements";

/** One gateway seat, in eye-width units (1 = one eye width). */
export interface MeyGatewaySeat {
  x: number;
  y: number;
  /** Paint order — lower draws first. */
  paint: number;
  /** Nudge applied after the uniform spread. Positive y moves down. */
  nudge?: { dx?: number; dy?: number };
  /** Glyph seat override; glyphs otherwise sit on the raw x/y. */
  glyph?: { x: number; y: number };
}

/** The gateway seats — the single source of truth. Add one entry and the
 * layout, paint order, positions, glyph seats and tight boxes all follow. */
export const GATEWAY_SEATS = {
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
  sun: { x: 0, y: 1, paint: 10, nudge: { dx: 0.2 }, glyph: { x: 0.2, y: 1 } },
  lightning: { x: 1, y: 1, paint: 11, nudge: { dx: -0.2 }, glyph: { x: 0.8, y: 1 } },
} satisfies Partial<Record<MeyCoreElement, MeyGatewaySeat>>;

/** Elements with full geometry that deliberately sit outside the mandala —
 * adding a new element means either seating it or listing it here. */
export const GATEWAY_SEATLESS: readonly MeyCoreElement[] = ["style", "delta", "halo", "ember", "quill", "burst", "orbit"];

/** Every element with a gateway seat — derived, never hand-listed. */
export type MeyGatewayElement = keyof typeof GATEWAY_SEATS;
export const GATEWAY_ELEMENTS = Object.keys(GATEWAY_SEATS) as MeyGatewayElement[];

/** Paint order — outer ring first, the enthroned pair last (on top). Also the
 * canonical order used by the axial carousel's gateway origin. */
export const GATEWAY_ORDER: MeyGatewayElement[] = [...GATEWAY_ELEMENTS].sort(
  (a, b) => GATEWAY_SEATS[a].paint - GATEWAY_SEATS[b].paint,
);
