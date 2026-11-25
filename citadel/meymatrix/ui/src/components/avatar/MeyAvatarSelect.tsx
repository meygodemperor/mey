"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "../../cn";
import type { MeyElement } from "../../elements";
import { resolveMeyElement, useMeyElement } from "../../provider/MeyProvider";
import { resolveMeyComponent } from "../../brand/registry";
import { useMeyElementTheme } from "../../brand/MeyMode";
import type { MeySelectImplProps } from "../../controls/MeySelect";
import "./avatar-controls.css";

/**
 * MeyAvatarSelect — sun's MeySelect re-build: native select, comic frame.
 * The open dropdown stays OS-rendered; only the closed field is voiced.
 */
export function MeyAvatarSelect({
  element = "sun",
  selectClassName,
  className,
  style,
  cssVars,
  children,
  ...rest
}: Omit<MeySelectImplProps, "element"> & { element?: MeyElement; cssVars?: CSSProperties }) {
  const resolved = resolveMeyElement(element, useMeyElement(), "MeySelect");
  const theme = useMeyElementTheme(resolved);
  return (
    <span
      className={cn("mey-select", "mey-sun", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-select
      data-element={resolved}
    >
      <select {...rest} className={cn("mey-select__control", selectClassName)}>
        {children as ReactNode}
      </select>
      <span className="mey-select__chevron" aria-hidden="true">
        ▾
      </span>
    </span>
  );
}
