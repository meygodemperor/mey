"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { useMeyEyeElement } from "./context";
import "./eye-tag.css";

export type MeyEyeTagVariant = "accent" | "solid" | "ink" | "outline";
export type MeyEyeTagSize = "sm" | "md" | "lg";

export interface MeyEyeTagProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Element whose theme voices the box. Defaults to the enclosing eye, then
   * the ambient MeyProvider. */
  element?: MeyElement;
  /** Skin preset. Default "accent". */
  variant?: MeyEyeTagVariant;
  /** Type/padding preset. Default "md". */
  size?: MeyEyeTagSize;
  /** Rotation in degrees. Default 0. Sets --mey-eye-tag-tilt. */
  rotate?: number;
  /** Extra token overrides, applied after the element theme. */
  cssVars?: CSSProperties;
  /** Text or custom content inside the box. */
  children: ReactNode;
}

export interface MeyEyeTagImplProps extends MeyEyeTagProps {
  element: MeyElement;
  variant: MeyEyeTagVariant;
  size: MeyEyeTagSize;
}

/**
 * MeyEyeTag — the tag box that rides an eye's top or bottom rim.
 *
 * Theme-aware by default: it self-scopes to its element (the enclosing eye's
 * element unless `element` overrides it), so colours, border, shadow and label
 * font match the eye. `variant` and `size` are the presets; `cssVars`,
 * `className` and `style` are the escape hatches for voice-specific work.
 * Position is owned by `MeyEye`'s `topTag` / `bottomTag` slots.
 */
export function MeyEyeTag(props: MeyEyeTagProps) {
  const eyeElement = useMeyEyeElement();
  const providerElement = useMeyElement();
  const element = resolveMeyElement(
    props.element ?? eyeElement,
    providerElement,
    "MeyEyeTag",
  );
  const Impl = resolveMeyComponent<MeyEyeTagImplProps>(element, "MeyEyeTag", MeyEyeTagFallback);
  return (
    <Impl
      {...props}
      element={element}
      variant={props.variant ?? "accent"}
      size={props.size ?? "md"}
    />
  );
}

function MeyEyeTagFallback({
  element,
  variant,
  size,
  rotate = 0,
  className,
  style,
  cssVars,
  children,
  ...rest
}: MeyEyeTagImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <span
      {...rest}
      className={cn("mey-eye-tag", `mey-eye-tag--${variant}`, `mey-eye-tag--${size}`, className)}
      style={{
        ...theme.vars,
        ...cssVars,
        ...(rotate ? ({ "--mey-eye-tag-tilt": `${rotate}deg` } as CSSProperties) : {}),
        ...style,
      }}
      data-mey-eye-tag
      data-element={element}
      data-variant={variant}
      data-size={size}
    >
      {children}
    </span>
  );
}
