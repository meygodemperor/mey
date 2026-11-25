"use client";

import type { CSSProperties, HTMLAttributes } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./controls.css";

export type MeyTagVariant = "default" | "secondary" | "outline";

export interface MeyTagProps extends HTMLAttributes<HTMLSpanElement> {
  /** Element whose accent voices the tag. Falls back to MeyProvider. */
  element?: MeyElement;
  variant?: MeyTagVariant;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

export interface MeyTagImplProps extends MeyTagProps {
  element: MeyElement;
}

/** MeyTag — the elemental badge/tag. */
export function MeyTag(props: MeyTagProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTag");
  const Impl = resolveMeyComponent<MeyTagImplProps>(element, "MeyTag", MeyTagFallback);
  return <Impl {...props} element={element} />;
}

function MeyTagFallback({ element, variant = "default", className, style, cssVars, ...rest }: MeyTagImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <span
      {...rest}
      className={cn("mey-tag", `mey-tag--${variant}`, className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-tag
      data-element={element}
      data-variant={variant}
    />
  );
}
