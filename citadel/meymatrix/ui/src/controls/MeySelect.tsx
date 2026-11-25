"use client";

import type { CSSProperties, ReactNode, SelectHTMLAttributes } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./controls.css";

export interface MeySelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className" | "style"> {
  /** Element whose accent frames the control. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Wrapper class. */
  className?: string;
  /** The native `<select>` class. */
  selectClassName?: string;
  /** Wrapper styles. */
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the wrapper. */
  cssVars?: CSSProperties;
  children?: ReactNode;
}

export interface MeySelectImplProps extends MeySelectProps {
  element: MeyElement;
}

/** MeySelect — the elemental select. A native `<select>` with a themed chevron. */
export function MeySelect(props: MeySelectProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeySelect");
  const Impl = resolveMeyComponent<MeySelectImplProps>(element, "MeySelect", MeySelectFallback);
  return <Impl {...props} element={element} />;
}

function MeySelectFallback({
  element,
  className,
  selectClassName,
  style,
  cssVars,
  children,
  ...rest
}: MeySelectImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <span
      className={cn("mey-select", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-select
      data-element={element}
    >
      <select {...rest} className={cn("mey-select__control", selectClassName)}>
        {children}
      </select>
      <span className="mey-select__chevron" aria-hidden="true">
        ▾
      </span>
    </span>
  );
}
