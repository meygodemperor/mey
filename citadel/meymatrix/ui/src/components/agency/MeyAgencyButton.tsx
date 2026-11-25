"use client";

import type { CSSProperties } from "react";
import type { MeyButtonImplProps } from "../MeyButton";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import "./agency.css";

/**
 * MeyAgencyButton — agency's MeyButton re-build, in MeyAgency voice.
 *
 * All voice lives in `./agency.css` (transplanted from MeyCult sources —
 * diffable against `meycult/core/styles/button.css`). This module is
 * structure only: semantic hooks, theme-vars spread, data attrs.
 * Sizes follow cult's scale (sm/md/lg → sm/default/lg); icon is square.
 */
export function MeyAgencyButton({
  element = "fire",
  variant = "default",
  size = "default",
  href,
  className,
  style,
  children,
  ...rest
}: MeyButtonImplProps) {
  const { mode } = useMeyMode();
  const classes = ["mey-button", "mey-button--agency", `mey-button--${variant}`, `mey-button--${size}`, className]
    .filter(Boolean)
    .join(" ");
  const merged: CSSProperties = { ...themeVarsFor(element, mode), ...style };

  if (href) {
    return (
      <a
        href={href}
        className={classes}
        style={merged}
        data-mey-button
        data-element={element}
        data-variant={variant}
        data-size={size}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      className={classes}
      style={merged}
      data-mey-button
      data-element={element}
      data-variant={variant}
      data-size={size}
      {...rest}
    >
      {children}
    </button>
  );
}
