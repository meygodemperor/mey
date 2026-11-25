"use client";

import type { CSSProperties } from "react";
import { cn } from "../../cn";
import type { MeyElement } from "../../elements";
import { resolveMeyElement, useMeyElement } from "../../provider/MeyProvider";
import { resolveMeyComponent } from "../../brand/registry";
import { useMeyElementTheme } from "../../brand/MeyMode";
import type { MeyInputImplProps } from "../../controls/MeyInput";
import "./avatar-controls.css";

/**
 * MeyAvatarInput — sun's MeyInput re-build: same native input, comic
 * chrome (ink frame, hard shadow) via the shared sun marker class.
 */
export function MeyAvatarInput({
  element = "sun",
  className,
  style,
  cssVars,
  ...rest
}: Omit<MeyInputImplProps, "element"> & { element?: MeyElement; cssVars?: CSSProperties }) {
  const resolved = resolveMeyElement(element, useMeyElement(), "MeyInput");
  const theme = useMeyElementTheme(resolved);
  return (
    <input
      {...rest}
      className={cn("mey-input", "mey-sun", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-input
      data-element={resolved}
    />
  );
}
