"use client";

import type { MeyWordmarkImplProps } from "../../wordmark/MeyWordmark";
import { useMeyMode } from "../../brand/MeyMode";
import { meyWordmarkVars } from "../../wordmark/vars";
import { MeyChiselLayers } from "../../wordmark/MeyChisel";
import "../../wordmark/wordmark.css";

/** The chisel reads solid and blocky at this depth; override via the prop. */
export const MEY_WAY_CHISEL_DEPTH = 0.18;

/**
 * MeyWayWordmark — the MeyGateway lockup, for the wordmark-only `way` element.
 *
 * "Mey" (Chakra Petch 700, theme ink — the shared prefix) + "Gateway"
 * (Space Grotesk) with WHITE faces, a purple border around them (so white
 * never bleeds into a white background), and a solid extruded chisel built
 * from bordered duplicate layers (so the extrusion is the bordered silhouette,
 * not the bare glyph). The `way` element has no eye/glyph/gateway geometry —
 * this title is its whole implementation. All voice lives in `wordmark.css`.
 */
export function MeyWayWordmark({
  mode: modeProp,
  accent,
  color,
  font,
  chisel = MEY_WAY_CHISEL_DEPTH,
  className,
  style,
}: MeyWordmarkImplProps) {
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const classes = ["mey-wordmark", "mey-wordmark--way", className].filter(Boolean).join(" ");
  const depth = Math.max(0, chisel);
  return (
    <span
      className={classes}
      data-mey-wordmark
      data-wordmark-element="way"
      data-mode={mode}
      style={{ ...meyWordmarkVars({ accent, color, font }), ...style }}
      role="img"
      aria-label="MeyGateway"
    >
      <span className="mey-wordmark__mey">Mey</span>
      <span className="mey-wordmark__mark">
        <MeyChiselLayers
          text="Gateway"
          depth={depth}
          color="var(--mey-wordmark-accent, #9146ef)"
        />
        <span className="mey-wordmark__face">Gateway</span>
      </span>
    </span>
  );
}
