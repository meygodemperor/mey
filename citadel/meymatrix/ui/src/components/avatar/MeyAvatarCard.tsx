"use client";

import type { CSSProperties } from "react";
import type { MeyCardImplProps } from "../MeyCard";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import "./avatar.css";

/**
 * MeyAvatarCard — avatar's MeyCard re-build, in MeyAvatar's comic voice
 * (`landing.css` .landing-card, the btn-burst sibling): flat white, 2px
 * ink frame, radius 12, hard 5px offset shadow, roomy padding. All voice
 * lives in `./avatar.css`; this module is structure only.
 */
export function MeyAvatarCard({ element = "sun", interactive, className, style, children, ...rest }: MeyCardImplProps) {
  const { mode } = useMeyMode();
  const classes = ["mey-card", "mey-card--avatar", className].filter(Boolean).join(" ");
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
