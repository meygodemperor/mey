"use client";

import type { CSSProperties } from "react";
import type { MeyCardImplProps } from "../MeyCard";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import "./sun.css";

/**
 * MeySunCard — sun's MeyCard re-build, in MeyGod's comic voice
 * (`landing.css` .landing-card, the btn-burst sibling): flat white, 2px
 * ink frame, radius 12, hard 5px offset shadow, roomy padding. All voice
 * lives in `./sun.css`; this module is structure only.
 */
export function MeySunCard({ element = "sun", interactive, className, style, children, ...rest }: MeyCardImplProps) {
  const { mode } = useMeyMode();
  const classes = ["mey-card", "mey-card--sun", className].filter(Boolean).join(" ");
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
