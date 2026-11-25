"use client";

import type { PrintPoint } from "./tileRects";

export interface MeyPrintMarkOptions {
  /** Ring outer diameter, mm. Default 6. */
  ring?: number;
  /** Ink stroke width, mm. Default 0.4. */
  stroke?: number;
  /** Centre dot diameter, mm. Default 1.5. */
  dot?: number;
  /** Ink color. Default #111111. */
  color?: string;
  /** Round white underlay so marks read over artwork. Default true. */
  halo?: boolean;
}

export interface MeyPrintMarksProps extends MeyPrintMarkOptions {
  /** Mark centres. Positioning context: the nearest positioned ancestor. */
  points: PrintPoint[];
}

/**
 * MeyPrintMarks — registration marks, dot + circle only.
 *
 * Each mark is a centre dot with a ring (circle) drawn around the dot as
 * origin. No crosshairs, no squares: the only halo is a round white underlay
 * circle, so nothing renders a hard corner. Centred exactly on each point so
 * two sheets sharing the point register by overlaying the marks. Render
 * inside an UNCLIPPED overlay — never inside a clipped artwork window.
 */
export function MeyPrintMarks({ points, ring = 6, stroke = 0.4, dot = 1.5, color = "#111111", halo = true }: MeyPrintMarksProps) {
  return (
    <>
      {points.map((p, i) => (
        <span
          key={i}
          className="mey-print-mark"
          style={{ left: `${p.x}mm`, top: `${p.y}mm` }}
          aria-hidden="true"
        >
          {halo && (
            <span
              className="mey-print-mark__halo"
              style={{ width: `${ring + 2.5}mm`, height: `${ring + 2.5}mm` }}
            />
          )}
          <span
            className="mey-print-mark__ring"
            style={{ width: `${ring}mm`, height: `${ring}mm`, border: `${stroke}mm solid ${color}` }}
          />
          <span
            className="mey-print-mark__dot"
            style={{ width: `${dot}mm`, height: `${dot}mm`, background: color }}
          />
        </span>
      ))}
    </>
  );
}
