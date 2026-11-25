/**
 * tileRects — pure tiling math for print registration. All units are mm.
 *
 * A master artwork area (artW x artH) is divided into a cols x rows grid of
 * tiles. Every tile carries a BLEED band on ALL FOUR sides (always — never
 * seam-only): the window a sheet prints is trim expanded by bleed, so each
 * neighbour duplicates the shared band and nothing is lost at a cut.
 *
 * Registration rule: marks are centred on TRIM corners in artwork coords.
 * A corner shared by two tiles is the same artwork point on both sheets,
 * so overlaying the two marks registers the artwork exactly,
 * independent of bleed.
 */

export interface PrintPoint {
  x: number;
  y: number;
}

export interface PrintRect extends PrintPoint {
  w: number;
  h: number;
}

export interface PrintTile {
  r: number;
  c: number;
  index: number;
  /** Exact tile area in artwork coords — the cut line. */
  trim: PrintRect;
  /** Trim expanded by bleed on all four sides — what the sheet prints. */
  bleed: PrintRect;
}

export interface TileGrid {
  cols: number;
  rows: number;
  artW: number;
  artH: number;
  bleed: number;
}

export function tileRects({ cols, rows, artW, artH, bleed }: TileGrid): PrintTile[] {
  if (!Number.isInteger(cols) || cols < 1) throw new Error(`tileRects: cols must be a positive integer (got ${cols})`);
  if (!Number.isInteger(rows) || rows < 1) throw new Error(`tileRects: rows must be a positive integer (got ${rows})`);
  if (!(artW > 0) || !(artH > 0)) throw new Error(`tileRects: artW/artH must be positive (got ${artW}x${artH})`);
  if (!(bleed >= 0)) throw new Error(`tileRects: bleed must be >= 0 (got ${bleed})`);
  const tileW = artW / cols;
  const tileH = artH / rows;
  const out: PrintTile[] = [];
  let index = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const trim: PrintRect = { x: c * tileW, y: r * tileH, w: tileW, h: tileH };
      out.push({
        r,
        c,
        index: index++,
        trim,
        bleed: { x: trim.x - bleed, y: trim.y - bleed, w: trim.w + bleed * 2, h: trim.h + bleed * 2 },
      });
    }
  }
  return out;
}

/**
 * Registration points for one tile: the 4 trim corners plus (optionally)
 * the 4 trim edge midpoints, in artwork coords. A point shared with a
 * neighbour tile is numerically identical on both — overlaying the two
 * printed marks registers the sheets exactly.
 */
export function tileMarks(tile: PrintTile, midpoints = true): PrintPoint[] {
  const { x, y, w, h } = tile.trim;
  const pts: PrintPoint[] = [
    { x, y },
    { x: x + w, y },
    { x, y: y + h },
    { x: x + w, y: y + h },
  ];
  if (midpoints) {
    pts.push(
      { x: x + w / 2, y },
      { x: x + w / 2, y: y + h },
      { x, y: y + h / 2 },
      { x: x + w, y: y + h / 2 },
    );
  }
  return pts;
}
