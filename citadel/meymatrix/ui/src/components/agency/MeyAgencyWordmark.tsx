"use client";

import type { MeyWordmarkImplProps } from "../../wordmark/MeyWordmark";
import { useMeyMode } from "../../brand/MeyMode";
import { meyWordmarkVars } from "../../wordmark/vars";
import "../../wordmark/wordmark.css";
import "./MeyAgencyWordmark.css";

/**
 * MeyAgencyWordmark — agency's MeyWordmark re-build: the MeyAgency canon lockup.
 *
 * "Mey" in the logo face (theme ink), "Agency" in the agency face with the
 * agency glow. This module is structure only; all voice lives in
 * `MeyAgencyWordmark.css`.
 */
export function MeyAgencyWordmark({ mode: modeProp, accent, color, font, className, style }: MeyWordmarkImplProps) {
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const classes = ["mey-wordmark", "mey-wordmark--agency", className].filter(Boolean).join(" ");
  return (
    <span
      className={classes}
      data-mey-wordmark
      data-wordmark-element="fire"
      data-mode={mode}
      style={{ ...meyWordmarkVars({ accent, color, font }), ...style }}
      role="img"
      aria-label="MeyAgency"
    >
      <span className="mey-wordmark__mey">Mey</span>
      <span className="mey-wordmark__mark">Agency</span>
    </span>
  );
}
