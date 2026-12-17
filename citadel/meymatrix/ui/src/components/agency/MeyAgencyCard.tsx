"use client";

import type { CSSProperties } from "react";
import type { MeyCardImplProps } from "../MeyCard";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import "./agency.css";

/**
 * MeyAgencyCard — agency's MeyCard re-build, in MeyAgency voice.
 *
 * All voice lives in `./agency.css` (transplanted from `MeyGlyphCard` +
 * `meycult/core/styles/tablet.css`). This module is structure only: the
 * glass frame, the always-on hieroglyph frieze strips (aria-hidden,
 * accent-tinted), naked children at source spacing (root padding 1rem
 * comes from CSS — call sites do NOT pad).
 */

const FRIEZE =
  "𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉ 𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉";

export function MeyAgencyCard({ element = "fire", interactive, className, style, children, ...rest }: MeyCardImplProps) {
  const { mode, packId } = useMeyMode();
  const classes = ["mey-card", "mey-card--agency", className].filter(Boolean).join(" ");
  const merged: CSSProperties = { ...themeVarsFor(element, mode, packId), ...style };

  return (
    <div
      className={classes}
      style={merged}
      data-mey-card
      data-element={element}
      data-interactive={interactive ? "true" : undefined}
      {...rest}
    >
      <div className="mey-card--agency-frieze" aria-hidden="true">
        {FRIEZE}
      </div>
      {children}
      <div className="mey-card--agency-frieze" aria-hidden="true">
        {FRIEZE}
      </div>
    </div>
  );
}
