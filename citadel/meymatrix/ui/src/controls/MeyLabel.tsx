"use client";

import type { CSSProperties, LabelHTMLAttributes } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./controls.css";

export interface MeyLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** Element whose type voice the label uses. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

export interface MeyLabelImplProps extends MeyLabelProps {
  element: MeyElement;
}

/** MeyLabel — the elemental form label. */
export function MeyLabel(props: MeyLabelProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyLabel");
  const Impl = resolveMeyComponent<MeyLabelImplProps>(element, "MeyLabel", MeyLabelFallback);
  return <Impl {...props} element={element} />;
}

function MeyLabelFallback({ element, className, style, cssVars, ...rest }: MeyLabelImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <label
      {...rest}
      className={cn("mey-label", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-label
      data-element={element}
    />
  );
}
