"use client";

import type { CSSProperties, InputHTMLAttributes } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./controls.css";

export interface MeyInputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Element whose accent frames the field. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

export interface MeyInputImplProps extends MeyInputProps {
  element: MeyElement;
}

/** MeyInput — the elemental text field. Native `<input>` under the hood. */
export function MeyInput(props: MeyInputProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyInput");
  const Impl = resolveMeyComponent<MeyInputImplProps>(element, "MeyInput", MeyInputFallback);
  return <Impl {...props} element={element} />;
}

function MeyInputFallback({ element, className, style, cssVars, ...rest }: MeyInputImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <input
      {...rest}
      className={cn("mey-input", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-input
      data-element={element}
    />
  );
}
