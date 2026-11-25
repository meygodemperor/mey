import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { tileRects, tileMarks } from "../src/print/tileRects";
import { MeyPrintFitBadge, type PrintPageFit } from "../src/print/MeyPrintFit";

describe("tileRects", () => {
  it("divides artwork into exact tiles with bleed on all four sides", () => {
    const tiles = tileRects({ cols: 2, rows: 1, artW: 421, artH: 150, bleed: 15 });
    expect(tiles).toHaveLength(2);
    expect(tiles[0].trim).toEqual({ x: 0, y: 0, w: 210.5, h: 150 });
    expect(tiles[0].bleed).toEqual({ x: -15, y: -15, w: 240.5, h: 180 });
    expect(tiles[1].trim).toEqual({ x: 210.5, y: 0, w: 210.5, h: 150 });
    expect(tiles[1].bleed).toEqual({ x: 195.5, y: -15, w: 240.5, h: 180 });
  });

  it("makes shared corners numerically identical on both tiles", () => {
    const [a, b] = tileRects({ cols: 2, rows: 1, artW: 421, artH: 150, bleed: 15 });
    const ma = tileMarks(a, false);
    const mb = tileMarks(b, false);
    // a's right corners == b's left corners: overlaying them registers exactly
    expect(ma[1]).toEqual(mb[0]);
    expect(ma[3]).toEqual(mb[2]);
  });

  it("emits corners plus midpoints on request", () => {
    const [t] = tileRects({ cols: 1, rows: 1, artW: 100, artH: 100, bleed: 10 });
    expect(tileMarks(t, false)).toHaveLength(4);
    expect(tileMarks(t, true)).toHaveLength(8);
    expect(tileMarks(t, true)).toContainEqual({ x: 50, y: 0 });
  });

  it("covers 2x2 grids in row-major order", () => {
    const tiles = tileRects({ cols: 2, rows: 2, artW: 200, artH: 100, bleed: 5 });
    expect(tiles.map((t) => [t.r, t.c, t.index])).toEqual([
      [0, 0, 0],
      [0, 1, 1],
      [1, 0, 2],
      [1, 1, 3],
    ]);
    // vertical neighbours share an edge too
    expect(tileMarks(tiles[0], false)[2]).toEqual(tileMarks(tiles[2], false)[0]);
  });

  it("rejects bad grids", () => {
    expect(() => tileRects({ cols: 0, rows: 1, artW: 1, artH: 1, bleed: 0 })).toThrow();
    expect(() => tileRects({ cols: 1, rows: 1, artW: -1, artH: 1, bleed: 0 })).toThrow();
    expect(() => tileRects({ cols: 1, rows: 1, artW: 1, artH: 1, bleed: -1 })).toThrow();
  });
});

describe("MeyPrintFitBadge", () => {
  const badge = (fit: PrintPageFit) =>
    renderToStaticMarkup(createElement(MeyPrintFitBadge, { fit }));

  it("reports measuring, fit, and overflow states", () => {
    expect(badge({ sheets: 0, worstMm: 0, fits: false, measured: false })).toContain("measuring");
    expect(badge({ sheets: 2, worstMm: 0, fits: true, measured: true })).toContain("×2");
    const bad = badge({ sheets: 2, worstMm: 3.25, fits: false, measured: true });
    expect(bad).toContain("+3.3mm");
    expect(bad).toContain('data-fit="false"');
  });

  it("flags screen chrome that would also print", () => {
    const bad = badge({ sheets: 2, worstMm: 0, fits: false, measured: true, chromePrints: true });
    expect(bad).toContain("chrome prints");
    expect(bad).toContain('data-fit="false"');
  });
});
