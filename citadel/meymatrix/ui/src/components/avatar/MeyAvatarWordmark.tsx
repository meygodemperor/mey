"use client";

import type { MeyWordmarkImplProps } from "../../wordmark/MeyWordmark";
import { useMeyMode } from "../../brand/MeyMode";
import { meyWordmarkVars } from "../../wordmark/vars";
import "../../wordmark/wordmark.css";

/**
 * MeyAvatarWordmark — sun's MeyWordmark re-build: the MeyAvatar canon lockup.
 *
 * "Mey" in Chakra Petch 700 (theme ink), the mark in Permanent Marker, title
 * case. Marker ships a single 400 weight, so the mark runs at its native
 * weight with no synthesised bold. The mark defaults to "Avatar" but honours
 * the `name` override, so a host can seat a different enterprise in the sun
 * without forking the lockup. This module is structure only; all voice lives
 * in `wordmark.css`.
 */
export function MeyAvatarWordmark({ name, mode: modeProp, accent, color, font, className, style }: MeyWordmarkImplProps) {
  const label = name ?? "Avatar";
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const classes = ["mey-wordmark", "mey-wordmark--avatar", className].filter(Boolean).join(" ");
  return (
    <span
      className={classes}
      data-mey-wordmark
      data-wordmark-element="sun"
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
