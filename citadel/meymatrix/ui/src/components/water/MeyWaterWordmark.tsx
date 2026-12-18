"use client";

import type { MeyWordmarkImplProps } from "../../wordmark/MeyWordmark";
import { useMeyMode } from "../../brand/MeyMode";
import { meyWordmarkVars } from "../../wordmark/vars";
import "../../wordmark/wordmark.css";

/**
 * MeyWaterWordmark — water's MeyWordmark re-build: the MeyHero canon lockup.
 *
 * "Mey" in Chakra Petch 700 (theme ink), the mark "Hero" in Philosopher,
 * set larger than the prefix so the enterprise name carries the lockup —
 * the live MeyHero wordmark voice (host-loaded via --font-load-philosopher
 * where available, Georgia fallback otherwise). The mark defaults to
 * "Hero" but honours the `name` override, so a host can seat a different
 * enterprise in the water element without forking the lockup. Structure
 * only; all voice lives in `wordmark.css`.
 */
export function MeyWaterWordmark({ name, mode: modeProp, accent, color, font, className, style }: MeyWordmarkImplProps) {
  const label = name ?? "Hero";
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const classes = ["mey-wordmark", "mey-wordmark--hero", className].filter(Boolean).join(" ");
  return (
    <span
      className={classes}
      data-mey-wordmark
      data-wordmark-element="water"
      data-mode={mode}
      style={{ ...meyWordmarkVars({ accent, color, font }), ...style }}
      role="img"
      aria-label={`Mey${label}`}
    >
      <span className="mey-wordmark__mey">Mey</span>
      <span className="mey-wordmark__mark">{label}</span>
    </span>
  );
}
