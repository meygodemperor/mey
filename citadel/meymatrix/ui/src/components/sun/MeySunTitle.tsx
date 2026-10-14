"use client";

import type { MeyTitleImplProps } from "../../title/MeyTitle";
import { useMeyMode } from "../../brand/MeyMode";
import { meyTitleVars } from "../../title/vars";
import "../../title/title.css";

/**
 * MeySunTitle — sun's MeyTitle re-build: the MeyGOD canon lockup.
 *
 * "Mey" in Chakra Petch 700 (theme ink), "GOD" in Ruthless Wreckin
 * blood-red. Transplanted from `meygod/core` `MeyBrandName` + `master-title.css`
 * .wordmark*. This module is structure only; all voice lives in `title.css`.
 */
export function MeySunTitle({ mode: modeProp, accent, color, font, className, style }: MeyTitleImplProps) {
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const classes = ["mey-title", "mey-title--sun", className].filter(Boolean).join(" ");
  return (
    <span
      className={classes}
      data-mey-title
      data-title-element="sun"
      data-mode={mode}
      style={{ ...meyTitleVars({ accent, color, font }), ...style }}
      role="img"
      aria-label="MeyGOD"
    >
      <span className="mey-title__mey">Mey</span>
      <span className="mey-title__mark">GOD</span>
    </span>
  );
}
