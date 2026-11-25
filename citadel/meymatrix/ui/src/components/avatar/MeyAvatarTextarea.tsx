"use client";

import type { CSSProperties } from "react";
import { cn } from "../../cn";
import type { MeyElement } from "../../elements";
import { resolveMeyElement, useMeyElement } from "../../provider/MeyProvider";
import { useMeyElementTheme } from "../../brand/MeyMode";
import type { MeyTextareaImplProps } from "../../controls/MeyTextarea";
import "./avatar-controls.css";

/**
 * MeyAvatarTextarea — sun's MeyTextarea re-build: native textarea,
 * comic frame, vertical resize kept.
 */
export function MeyAvatarTextarea({
  element = "sun",
  className,
  style,
  cssVars,
  ...rest
}: Omit<MeyTextareaImplProps, "element"> & {
  element?: MeyElement;
  cssVars?: CSSProperties;
}) {
  const resolved = resolveMeyElement(element, useMeyElement(), "MeyTextarea");
  const theme = useMeyElementTheme(resolved);
  return (
    <textarea
      {...rest}
      className={cn("mey-textarea", "mey-sun", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-textarea
      data-element={resolved}
    />
  );
}
