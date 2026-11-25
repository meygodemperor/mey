"use client";

import type { CSSProperties, TextareaHTMLAttributes } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./controls.css";

export interface MeyTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className" | "style"> {
  /** Element whose accent frames the field. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

export interface MeyTextareaImplProps extends MeyTextareaProps {
  element: MeyElement;
  className?: string;
  style?: CSSProperties;
}

/** MeyTextarea — the elemental multiline field. Native `<textarea>` under the hood. */
export function MeyTextarea(props: MeyTextareaProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTextarea");
  const Impl = resolveMeyComponent<MeyTextareaImplProps>(element, "MeyTextarea", MeyTextareaFallback);
  return <Impl {...props} element={element} />;
}

function MeyTextareaFallback({ element, className, style, cssVars, ...rest }: MeyTextareaImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <textarea
      {...rest}
      className={cn("mey-textarea", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-textarea
      data-element={element}
    />
  );
}
