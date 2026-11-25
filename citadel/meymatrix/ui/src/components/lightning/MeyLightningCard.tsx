"use client";

import type { CSSProperties } from "react";
import type { MeyCardImplProps } from "../MeyCard";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import "./lightning.css";

/**
 * MeyLightningCard — lightning's MeyCard re-build.
 *
 * A paper card with a 2px ink keyline and a hard offset shadow. Call sites
 * set spacing through `--card-pad` (e.g. `--card-pad: 0` when the card wraps
 * a media plate).
 */
export function MeyLightningCard({ element = "lightning", interactive, className, style, children, ...rest }: MeyCardImplProps) {
  const { mode } = useMeyMode();
  const classes = ["mey-card", "mey-card--lightning", className].filter(Boolean).join(" ");
  const merged: CSSProperties = { ...themeVarsFor(element, mode), ...style };

  return (
    <div
      className={classes}
      style={merged}
      data-mey-card
      data-element={element}
      data-interactive={interactive ? "true" : undefined}
      {...rest}
    >
      {children}
    </div>
  );
}
