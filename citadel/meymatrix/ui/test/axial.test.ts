import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AXIAL_NUDGE,
  AXIAL_POSITIONS,
  AXIAL_SLOTS,
  AXIAL_UNITS,
  AXIAL_ORIGINS,
  MeyAxial,
  axialEyeWidth,
} from "../src/axial";

describe("AXIAL_ORIGINS", () => {
  it("seats sun center with sky above, abyss below, four diagonals", () => {
    expect(AXIAL_ORIGINS.sun).toEqual({
      center: "sun",
      top: "sky",
      bottom: "abyss",
      upperLeft: "fire",
      lowerLeft: "earth",
      upperRight: "air",
      lowerRight: "water",
    });
  });

  it("seats lightning center in the same spaces, swapped diagonals", () => {
    expect(AXIAL_ORIGINS.lightning).toEqual({
      center: "lightning",
      top: "sky",
      bottom: "abyss",
      upperLeft: "wheel",
      lowerLeft: "cross",
      upperRight: "shadow",
      lowerRight: "tree",
    });
  });

  it("covers seven distinct elements per origin", () => {
    for (const v of ["sun", "lightning"] as const) {
      const els = Object.values(AXIAL_ORIGINS[v]);
      expect(els).toHaveLength(7);
      expect(new Set(els).size).toBe(7);
    }
  });

  it("shares one slot frame between variants", () => {
    expect(Object.keys(AXIAL_SLOTS).sort()).toEqual(
      ["bottom", "center", "lowerLeft", "lowerRight", "top", "upperLeft", "upperRight"],
    );
    expect(AXIAL_SLOTS.center).toEqual({ x: 0, y: 0 });
    expect(AXIAL_SLOTS.top).toEqual({ x: 0, y: -1.5 });
    expect(AXIAL_SLOTS.bottom).toEqual({ x: 0, y: 1.5 });
  });

  it("mirrors diagonals across the center axes", () => {
    expect(AXIAL_SLOTS.upperLeft).toEqual({ x: -1, y: -0.5 });
    expect(AXIAL_SLOTS.upperRight).toEqual({ x: 1, y: -0.5 });
    expect(AXIAL_SLOTS.lowerLeft).toEqual({ x: -1, y: 0.5 });
    expect(AXIAL_SLOTS.lowerRight).toEqual({ x: 1, y: 0.5 });
  });
});

describe("AXIAL_UNITS", () => {
  it("centers the tight box on the variant center", () => {
    const { x, y, w, h } = AXIAL_UNITS;
    expect([x, y, w, h].every(Number.isFinite)).toBe(true);
    expect(x + w / 2).toBeCloseTo(0, 9);
    expect(y + h / 2).toBeCloseTo(0, 9);
  });

  it("spreads slots with the shared rhythm factors plus nudges", () => {
    for (const [slot, p] of Object.entries(AXIAL_SLOTS)) {
      const q = AXIAL_POSITIONS[slot as keyof typeof AXIAL_POSITIONS];
      const nudge = AXIAL_NUDGE[slot as keyof typeof AXIAL_NUDGE] ?? {};
      expect(q.x).toBeCloseTo(p.x * 1.5 + (nudge.dx ?? 0), 9);
      expect(q.y).toBeCloseTo(p.y * 2.22 + (nudge.dy ?? 0), 9);
    }
    expect(AXIAL_NUDGE.top).toEqual({ dy: 1.5 });
    expect(AXIAL_NUDGE.bottom).toEqual({ dy: -1.5 });
    expect(AXIAL_NUDGE.upperLeft).toEqual({ dy: 0.25 });
    expect(AXIAL_NUDGE.upperRight).toEqual({ dy: 0.25 });
    expect(AXIAL_NUDGE.lowerLeft).toEqual({ dy: -0.25 });
    expect(AXIAL_NUDGE.lowerRight).toEqual({ dy: -0.25 });
  });

  it("derives eye width from axial width", () => {
    const { w } = AXIAL_UNITS;
    for (const px of [222, 444, 888]) {
      expect(axialEyeWidth(px) * w).toBeCloseTo(px, 9);
    }
  });
});

describe("MeyAxial seatEnabled/seatLabel/seatSelected", () => {
  const seatTag = (html: string, element: string) =>
    html.match(new RegExp(`<button[^>]*data-axial-seat="${element}"[^>]*>`))?.[0] ?? "";

  it("renders only enabled seats as buttons; disabled seats stay bare divs", () => {
    const html = renderToStaticMarkup(
      createElement(MeyAxial, { onSeat: () => {}, seatEnabled: (el) => el === "water" }),
    );
    expect(seatTag(html, "water")).toBeTruthy();
    expect(seatTag(html, "sun")).toBe("");
    expect(html).toContain('data-axial-seat="sun"');
    expect(html).not.toMatch(/<button[^>]*data-axial-seat="fire"/);
  });

  it("defaults seat names to Mark <element> with no tab semantics", () => {
    const html = renderToStaticMarkup(createElement(MeyAxial, { onSeat: () => {} }));
    expect(seatTag(html, "water")).toContain('aria-label="Mark water"');
    expect(html).not.toContain('role="tab"');
    expect(html).not.toContain("aria-selected");
  });

  it("seatLabel names the buttons; seatSelected adds tab semantics + roving stop", () => {
    const html = renderToStaticMarkup(
      createElement(MeyAxial, {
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
