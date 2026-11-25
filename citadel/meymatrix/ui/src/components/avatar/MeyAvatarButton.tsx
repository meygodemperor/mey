"use client";

import type { CSSProperties } from "react";
import type { MeyButtonImplProps } from "../MeyButton";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import "./avatar.css";

/**
 * MeyAvatarButton — avatar's MeyButton re-build, in MeyAvatar's comic voice.
 *
 * All voice lives in `./avatar.css` (transplanted from `landing.css`
 * btn-burst / btn-paper + core tones). This module is structure only:
 * semantic hooks, theme-vars spread, data attrs. Sizes follow the
 * landing scale (burst/paper), not the core control scale.
 */
export function MeyAvatarButton({
  element = "sun",
  variant = "default",
  size = "default",
  href,
  className,
  style,
  children,
  ...rest
}: MeyButtonImplProps) {
  const { mode } = useMeyMode();
  const classes = ["mey-button", "mey-button--avatar", `mey-button--${variant}`, `mey-button--${size}`, className]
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
