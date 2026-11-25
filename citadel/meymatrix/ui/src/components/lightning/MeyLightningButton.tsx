"use client";

import type { CSSProperties } from "react";
import type { MeyButtonImplProps } from "../MeyButton";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import "./lightning.css";

/**
 * MeyLightningButton — lightning's MeyButton re-build, in the MeyPower voice.
 *
 * All voice lives in `./lightning.css`: 2px ink keyline, accent fill, hard
 * offset shadow, hover lift. This module is structure only — semantic hooks,
 * theme-vars spread, data attrs.
 */
export function MeyLightningButton({
  element = "lightning",
  variant = "default",
  size = "default",
  href,
  className,
  style,
  children,
  ...rest
}: MeyButtonImplProps) {
  const { mode } = useMeyMode();
  const classes = ["mey-button", "mey-button--lightning", `mey-button--${variant}`, `mey-button--${size}`, className]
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
