"use client";

import type { MeyWordmarkImplProps } from "../../wordmark/MeyWordmark";
import { useMeyMode } from "../../brand/MeyMode";
import { meyWordmarkVars } from "../../wordmark/vars";
import "../../wordmark/wordmark.css";
import "./lightning.css";

/**
 * MeyLightningWordmark — lightning's MeyWordmark re-build: the canon lockup.
 *
 * `Mey` stays Chakra Petch in the mode ink (the base sheet owns it); the mark
 * takes the element's logo face in the accent. The mark defaults to
 * "Superpower" but honours the `name` override, so a host can seat a renamed enterprise in
 * the lightning without forking the lockup. No marker underline, no chisel, no
 * tone API — the accent is the only extra colour.
 */
export function MeyLightningWordmark({ name, mode: modeProp, accent, color, font, className, style }: MeyWordmarkImplProps) {
  const label = name ?? "Superpower";
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const classes = ["mey-wordmark", "mey-wordmark--lightning", className].filter(Boolean).join(" ");
  return (
    <span
      className={classes}
      data-mey-wordmark
      data-wordmark-element="lightning"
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
