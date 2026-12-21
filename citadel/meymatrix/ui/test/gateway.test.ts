import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ELEMENTS } from "../src/elements";
import {
  GATEWAY_ELEMENTS,
  GATEWAY_SEATLESS,
  GATEWAY_LAYOUT,
  GATEWAY_NUDGE,
  GATEWAY_POSITIONS,
  GATEWAY_UNITS,
  GATEWAY_EXTENDED_UNITS,
  GATEWAY_WAY_GAP,
  GATEWAY_WAY_POSITION,
  GATEWAY_GLYPH_SLOT,
  GATEWAY_GLYPH_UNITS,
  GATEWAY_GLYPH_POSITIONS,
  GATEWAY_X_SPACING,
  GATEWAY_Y_SPACING,
  gatewayEyeWidth,
  MeyGateway,
} from "../src/gateway";

const at = (id: (typeof GATEWAY_ELEMENTS)[number]) => GATEWAY_LAYOUT[id];

describe("GATEWAY_LAYOUT", () => {
  it("seats every gateway element once — never the way extra", () => {
    expect(new Set(GATEWAY_ELEMENTS).size).toBe(GATEWAY_ELEMENTS.length);
    expect(Object.keys(GATEWAY_LAYOUT).sort()).toEqual([...GATEWAY_ELEMENTS].sort());
    expect(GATEWAY_SEATLESS).toEqual(["way", "exchange"]);
    expect(GATEWAY_ELEMENTS).not.toContain("way");
  });

  it("accounts for every element — seated or explicitly seatless", () => {
    const covered = [...GATEWAY_ELEMENTS, ...GATEWAY_SEATLESS].sort();
    expect(covered).toEqual(ELEMENTS.map((e) => e.id).sort());
  });

  it("enthrons sun and lightning side by side on the center row", () => {
    expect(at("sun")).toEqual({ x: 0, y: 1 });
    expect(at("lightning")).toEqual({ x: 1, y: 1 });
  });

  it("stacks cross/sun/abyss and sky/lightning/shadow in columns", () => {
    expect(at("cross")).toEqual({ x: 0, y: 0 });
    expect(at("abyss")).toEqual({ x: 0, y: 2 });
    expect(at("sky")).toEqual({ x: 1, y: 0 });
    expect(at("shadow")).toEqual({ x: 1, y: 2 });
  });

  it("places the diagonals on the half rows", () => {
    expect(at("fire")).toEqual({ x: -1, y: 0.5 });
    expect(at("earth")).toEqual({ x: -1, y: 1.5 });
    expect(at("air")).toEqual({ x: 2, y: 0.5 });
    expect(at("water")).toEqual({ x: 2, y: 1.5 });
  });

  it("sets wheel and tree on the center axis, outer rows", () => {
    expect(at("wheel")).toEqual({ x: 0.5, y: -1 });
    expect(at("tree")).toEqual({ x: 0.5, y: 3 });
  });

  it("mirrors across the center axis and the center row", () => {
    const xMir = (p: { x: number; y: number }) => ({ x: 1 - p.x, y: p.y });
    const yMir = (p: { x: number; y: number }) => ({ x: p.x, y: 2 - p.y });
    const xPairs: ["sun" | "cross" | "abyss" | "fire" | "earth", "lightning" | "sky" | "shadow" | "air" | "water"][] = [
      ["sun", "lightning"], ["cross", "sky"], ["abyss", "shadow"],
      ["fire", "air"], ["earth", "water"],
    ];
    for (const [a, b] of xPairs) expect(xMir(at(a))).toEqual(at(b));
    expect(yMir(at("wheel"))).toEqual(at("tree"));
  });
});

describe("GATEWAY_UNITS", () => {
  it("spreads about the midpoint with the agreed factors", () => {
    expect(GATEWAY_X_SPACING).toBe(1.5);
    expect(GATEWAY_Y_SPACING).toBe(2.22);
    for (const id of GATEWAY_ELEMENTS) {
      const p = GATEWAY_LAYOUT[id];
      const nudge = GATEWAY_NUDGE[id] ?? {};
      expect(GATEWAY_POSITIONS[id].x).toBeCloseTo(
        0.5 + (p.x - 0.5) * 1.5 + (nudge.dx ?? 0), 9,
      );
      expect(GATEWAY_POSITIONS[id].y).toBeCloseTo(
        1 + (p.y - 1) * 2.22 + (nudge.dy ?? 0), 9,
      );
    }
  });
  it("pins the agreed nudge values", () => {
    expect(GATEWAY_NUDGE.wheel).toEqual({ dy: 1.5 });
    expect(GATEWAY_NUDGE.tree).toEqual({ dy: -0.75 });
    expect(GATEWAY_NUDGE.fire).toEqual({ dy: 0.25 });
    expect(GATEWAY_NUDGE.air).toEqual({ dy: 0.25 });
    expect(GATEWAY_NUDGE.earth).toEqual({ dy: -0.25 });
    expect(GATEWAY_NUDGE.water).toEqual({ dy: -0.25 });
    expect(GATEWAY_NUDGE.cross).toEqual({ dy: 0.5 });
    expect(GATEWAY_NUDGE.sky).toEqual({ dy: 0.5 });
    expect(GATEWAY_NUDGE.sun).toEqual({ dx: 0.2 });
    expect(GATEWAY_NUDGE.lightning).toEqual({ dx: -0.2 });
  });
  it("centers the seats midpoint on X, hugs ink on Y", () => {
    // The ink union is heavier on the right (air/water surrounds) — the box
    // mirrors the farther extreme so the wheel pole sits on canvas center.
    // Y still hugs: wheel ink tops the canvas, tree ink bottoms it, each one
    // pad past the ink. Follows the emblem art — if art changes, recompute
    // these from the tight boxes.
    const { x, y, w, h } = GATEWAY_UNITS;
    expect([x, y, w, h].every(Number.isFinite)).toBe(true);
    expect(w).toBeGreaterThan(0);
    expect(h).toBeGreaterThan(0);
    expect(x + w / 2).toBeCloseTo(0.5, 9);
    expect(y).toBeCloseTo(-2.74, 1);
    expect(h).toBeCloseTo(8.07, 1);
  });

  it("draws sun/lightning toward the axis — closer pair, same row", () => {
    const sun = GATEWAY_POSITIONS.sun, light = GATEWAY_POSITIONS.lightning;
    expect(sun.y).toBeCloseTo(1, 9);
    expect(light.y).toBeCloseTo(1, 9);
    expect(sun.x).toBeCloseTo(-0.05, 9);
    expect(light.x).toBeCloseTo(1.05, 9);
    expect(light.x - sun.x).toBeCloseTo(1.1, 9);
    expect(sun.x + light.x).toBeCloseTo(1, 9);
  });
  it("derives eye width from gateway width", () => {
    const { w } = GATEWAY_UNITS;
    for (const px of [222, 444, 888]) {
      expect(gatewayEyeWidth(px) * w).toBeCloseTo(px, 9);
    }
  });
});

describe("GATEWAY_GLYPH_UNITS", () => {
  it("seats sun/lightning closer on the center row, all else on the raw grid", () => {
    expect(GATEWAY_GLYPH_POSITIONS.sun).toEqual({ x: 0.2, y: 1 });
    expect(GATEWAY_GLYPH_POSITIONS.lightning).toEqual({ x: 0.8, y: 1 });
    for (const id of GATEWAY_ELEMENTS) {
      if (id === "sun" || id === "lightning") continue;
      expect(GATEWAY_GLYPH_POSITIONS[id]).toEqual(GATEWAY_LAYOUT[id]);
    }
  });
  it("is the raw 5+2 row grid padded by half a slot — no spread, no nudges", () => {
    expect(GATEWAY_GLYPH_SLOT).toBe(0.88);
    const pad = GATEWAY_GLYPH_SLOT / 2;
    expect(GATEWAY_GLYPH_UNITS.x).toBeCloseTo(-1 - pad, 9);
    expect(GATEWAY_GLYPH_UNITS.w).toBeCloseTo(3 + GATEWAY_GLYPH_SLOT, 9);
    expect(GATEWAY_GLYPH_UNITS.y).toBeCloseTo(-1 - pad, 9);
    expect(GATEWAY_GLYPH_UNITS.h).toBeCloseTo(4 + GATEWAY_GLYPH_SLOT, 9);
    // same midpoint as the eye box
    expect(GATEWAY_GLYPH_UNITS.x + GATEWAY_GLYPH_UNITS.w / 2).toBeCloseTo(0.5, 9);
    expect(GATEWAY_GLYPH_UNITS.y + GATEWAY_GLYPH_UNITS.h / 2).toBeCloseTo(1, 9);
  });
});

describe("MeyGateway glyph", () => {
  it("renders one glyph per seat in the raw layout seats", () => {
    const html = renderToStaticMarkup(createElement(MeyGateway, { width: 444, glyph: true }));
    expect(html.match(/mey-glyph/g)?.length).toBe(GATEWAY_ELEMENTS.length);
    for (const id of GATEWAY_ELEMENTS) expect(html).toContain(`data-element="${id}"`);
    expect(html).not.toContain(`data-element="style"`);
    expect(html).not.toContain("mey-eye");
    expect(html).toContain("aspect-ratio:1 / 1");
  });

  it("keeps eyes by default", () => {
    const html = renderToStaticMarkup(createElement(MeyGateway, { width: 444 }));
    expect(html).toContain("mey-eye");
    expect(html).not.toContain("mey-glyph");
  });
});

describe("MeyGateway seatEnabled/seatLabel/seatSelected", () => {
  // eslint-disable-next-line prefer-regex-literals
  const seatTag = (html: string, element: string) =>
    html.match(new RegExp(`<button[^>]*data-gateway-seat="${element}"[^>]*>`))?.[0] ?? "";

  it("renders only enabled seats as buttons; disabled seats stay bare divs", () => {
    const html = renderToStaticMarkup(
      createElement(MeyGateway, { width: 444, onSeat: () => {}, seatEnabled: (el) => el === "sky" }),
    );
    expect(seatTag(html, "sky")).toBeTruthy();
    expect(seatTag(html, "sun")).toBe("");
    expect(html).toContain('data-gateway-seat="sun"');
    expect(html).not.toMatch(/<button[^>]*data-gateway-seat="water"/);
  });

  it("defaults seat names to Mark <element> with no tab semantics", () => {
    const html = renderToStaticMarkup(createElement(MeyGateway, { width: 444, onSeat: () => {} }));
    expect(seatTag(html, "water")).toContain('aria-label="Mark water"');
    expect(html).not.toContain('role="tab"');
    expect(html).not.toContain("aria-selected");
  });

  it("seatLabel names the buttons; seatSelected adds tab semantics + roving stop", () => {
    const html = renderToStaticMarkup(
      createElement(MeyGateway, {
        width: 444,
        onSeat: () => {},
        seatEnabled: (el) => el === "water" || el === "sky",
        seatLabel: (el) => (el === "water" ? "Journal" : "Mandala"),
        seatSelected: (el) => el === "sky",
      }),
    );
    const water = seatTag(html, "water");
    const sky = seatTag(html, "sky");
    expect(water).toContain('aria-label="Journal"');
    expect(water).toContain('role="tab"');
    expect(water).toContain('aria-selected="false"');
    expect(water).toContain('tabindex="-1"');
    expect(sky).toContain('aria-label="Mandala"');
    expect(sky).toContain('aria-selected="true"');
    expect(sky).toContain('tabindex="0"');
  });
});

describe("MeyGateway extended — the way seat", () => {
  it("grows the canvas by one row; the twelve keep their box", () => {
    expect(GATEWAY_EXTENDED_UNITS.w).toBe(GATEWAY_UNITS.w);
    expect(GATEWAY_EXTENDED_UNITS.h).toBeGreaterThan(GATEWAY_UNITS.h);
    // the way center sits one abyss→tree step below the tree, on the axis
    expect(GATEWAY_WAY_POSITION.x).toBe(0.5);
    expect(GATEWAY_WAY_GAP).toBeCloseTo(
      GATEWAY_POSITIONS.tree.y - GATEWAY_POSITIONS.abyss.y, 9,
    );
    expect(GATEWAY_WAY_POSITION.y - GATEWAY_POSITIONS.tree.y).toBeCloseTo(
      GATEWAY_WAY_GAP, 9,
    );
    expect(GATEWAY_WAY_POSITION.y).toBeGreaterThan(GATEWAY_POSITIONS.tree.y);
  });

  it("renders no way seat by default", () => {
    const html = renderToStaticMarkup(createElement(MeyGateway, { width: 444 }));
    expect(html).not.toContain('data-gateway-seat="way"');
  });

  it("extended seats the way eye below the tree, taller canvas", () => {
    const html = renderToStaticMarkup(
      createElement(MeyGateway, {
        width: 444,
        extended: true,
        wayTag: "MeyGateway",
        onWay: () => {},
      }),
    );
    expect(html).toContain('data-gateway-seat="way"');
    expect(html).toContain('aria-label="The way"');
    expect(html).toContain("MeyGateway");
    // first aspect-ratio in the markup is the root canvas — taller than twelve
    const ar = html.match(/aspect-ratio:([^;"]+)/)?.[1] ?? "";
    const [arW, arH] = ar.split("/").map((n) => parseFloat(n));
    expect(arW / arH).toBeLessThan(GATEWAY_UNITS.w / GATEWAY_UNITS.h);
  });

  it("wayLabel names the seat; no handler keeps it bare", () => {
    const bare = renderToStaticMarkup(
      createElement(MeyGateway, { width: 444, extended: true, wayLabel: "The gate" }),
    );
    expect(bare).toContain('data-gateway-seat="way"');
    expect(bare).not.toMatch(/<button[^>]*data-gateway-seat="way"/);
    const button = renderToStaticMarkup(
      createElement(MeyGateway, {
        width: 444,
        extended: true,
        wayLabel: "The gate",
        onWay: () => {},
      }),
    );
    expect(button.match(/<button[^>]*data-gateway-seat="way"/)).toBeTruthy();
    expect(button).toContain('aria-label="The gate"');
  });

  it("glyph mode ignores extended", () => {
    const html = renderToStaticMarkup(
      createElement(MeyGateway, { width: 444, glyph: true, extended: true, onWay: () => {} }),
    );
    expect(html).not.toContain('data-gateway-seat="way"');
  });

  it("the way tag rides under the eye, not under the torii pillars", () => {
    const html = renderToStaticMarkup(
      createElement(MeyGateway, { width: 444, extended: true, wayTag: "MeyGateway" }),
    );
    const pct = html.match(
      /data-gateway-seat="way"[\s\S]*?--eye-tag-bottom:([\d.]+)%/,
    )?.[1];
    expect(pct).toBeTruthy();
    // eye-anchored ≈40% of frame height; tight-rim anchored would be ≈19%
    expect(parseFloat(pct!)).toBeGreaterThan(35);
    expect(parseFloat(pct!)).toBeLessThan(45);
  });
});
