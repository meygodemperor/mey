"use client";

import { useId, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./controls.css";

export interface MeySwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "className" | "style"> {
  /** Element whose accent fills the track when checked. Falls back to MeyProvider. */
  element?: MeyElement;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Optional visual label. `aria-label` still wins for assistive tech. */
  label?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

export interface MeySwitchImplProps extends MeySwitchProps {
  element: MeyElement;
}

/** MeySwitch — the elemental switch. Native button semantics, no Radix. */
export function MeySwitch(props: MeySwitchProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeySwitch");
  const Impl = resolveMeyComponent<MeySwitchImplProps>(element, "MeySwitch", MeySwitchFallback);
  return <Impl {...props} element={element} />;
}

function MeySwitchFallback({
  element,
  checked,
  defaultChecked = false,
  onCheckedChange,
  label,
  className,
  style,
  cssVars,
  id: idProp,
  disabled,
  onClick,
  ...rest
}: MeySwitchImplProps) {
  const theme = useMeyElementTheme(element);
  const autoId = useId();
  const id = idProp ?? autoId;
  const [internal, setInternal] = useState(defaultChecked);
  const controlled = checked !== undefined;
  const on = controlled ? checked : internal;

  const toggle = () => {
    if (disabled) return;
    const next = !on;
    if (!controlled) setInternal(next);
    onCheckedChange?.(next);
  };

  return (
    <span
      className={cn("mey-switch-field", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-switch
      data-element={element}
      data-state={on ? "checked" : "unchecked"}
    >
      <button
        {...rest}
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        {...(label ? { "aria-labelledby": `${id}-label` } : {})}
        disabled={disabled}
        className="mey-switch"
        data-state={on ? "checked" : "unchecked"}
        onClick={(event) => {
          toggle();
          onClick?.(event);
        }}
      >
        <span className="mey-switch__thumb" aria-hidden="true" />
      </button>
      {label && (
        <label id={`${id}-label`} htmlFor={id} className="mey-switch__label">
          {label}
        </label>
      )}
    </span>
  );
}
