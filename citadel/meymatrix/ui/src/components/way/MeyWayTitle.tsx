"use client";

import type { MeyTitleImplProps } from "../../title/MeyTitle";
import { useMeyMode } from "../../brand/MeyMode";
import { meyTitleVars } from "../../title/vars";
import { MeyChiselLayers } from "../../wordmark/MeyChisel";
import "../../title/title.css";

/** The chisel reads solid and blocky at this depth; override via the prop. */
export const MEY_WAY_CHISEL_DEPTH = 0.18;

/**
 * MeyWayTitle — the MeyGateway lockup, for the title-only `way` element.
 *
 * "Mey" (Chakra Petch 700, theme ink — the shared prefix) + "Gateway"
 * (Space Grotesk) with WHITE faces, a purple border around them (so white
 * never bleeds into a white background), and a solid extruded chisel built
 * from bordered duplicate layers (so the extrusion is the bordered silhouette,
 * not the bare glyph). The `way` element has no eye/glyph/gateway geometry —
 * this title is its whole implementation. All voice lives in `title.css`.
 */
export function MeyWayTitle({
  mode: modeProp,
  accent,
  color,
  font,
  chisel = MEY_WAY_CHISEL_DEPTH,
  className,
  style,
}: MeyTitleImplProps) {
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const classes = ["mey-title", "mey-title--way", className].filter(Boolean).join(" ");
  const depth = Math.max(0, chisel);
  return (
    <span
      className={classes}
      data-mey-title
      data-title-element="way"
      data-mode={mode}
      style={{ ...meyTitleVars({ accent, color, font }), ...style }}
      role="img"
      aria-label="MeyGateway"
    >
      <span className="mey-title__mey">Mey</span>
      <span className="mey-title__mark">
        <MeyChiselLayers
          text="Gateway"
          depth={depth}
          color="var(--mey-title-accent, #9146ef)"
        />
        <span className="mey-title__face">Gateway</span>
      </span>
    </span>
  );
}
