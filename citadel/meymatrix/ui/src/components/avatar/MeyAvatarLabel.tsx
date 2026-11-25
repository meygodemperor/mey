"use client";

import type { CSSProperties, LabelHTMLAttributes, ReactNode } from "react";
import { cn } from "../../cn";
import type { MeyElement } from "../../elements";
import { resolveMeyElement, useMeyElement } from "../../provider/MeyProvider";
import { useMeyElementTheme } from "../../brand/MeyMode";
import "./avatar-controls.css";

/**
 * MeyAvatarLabel — sun's MeyLabel re-build: the comic kicker voice
 * (accent marker, wide-tracked Oswald caps).
 */
export function MeyAvatarLabel({
  element = "sun",
  className,
  style,
  cssVars,
  children,
  ...rest
}: LabelHTMLAttributes<HTMLLabelElement> & {
  element?: MeyElement;
  cssVars?: CSSProperties;
  children?: ReactNode;
}) {
  const resolved = resolveMeyElement(element, useMeyElement(), "MeyLabel");
  const theme = useMeyElementTheme(resolved);
  return (
    <label
      {...rest}
      className={cn("mey-label", "mey-sun", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-label
      data-element={resolved}
    >
      {children}
    </label>
  );
}
