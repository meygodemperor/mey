"use client";

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./mey-button.css";

/** Visual variant — the canonical button vocabulary. Closed: elements re-skin members, never add. */
export type MeyButtonVariant = "default" | "destructive" | "secondary" | "outline" | "ghost" | "link";

export type MeyButtonSize = "default" | "sm" | "lg" | "icon";

export interface MeyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Deprecated styling vocabulary — prefer `theme`. Falls back to MeyProvider. */
  element?: MeyElement;
  variant?: MeyButtonVariant;
  size?: MeyButtonSize;
  /** Render an anchor instead of a button when `href` is provided. */
  href?: string;
  children: ReactNode;
}

export interface MeyButtonImplProps extends MeyButtonProps {
  element: MeyElement;
}

/** Canonical size classes — legacy Tailwind vocabulary, kept for the element
 * forks until they convert to token slots. Deprecated: the canonical button
 * is slot-driven CSS now (mey-button.css). */
export const MEY_BUTTON_SIZES: Record<MeyButtonSize, string> = {
  default: "h-9 px-4 py-2",
  sm: "h-8 rounded-md px-3 text-xs",
  lg: "h-10 rounded-md px-8",
  icon: "h-9 w-9",
};

/**
 * MeyButton — the element-aware button proxy.
 *
 * The fallback is the token-driven button. It self-scopes the resolved
 * element's theme, so it is tinted by element even outside a shell. Every
 * variant/size is also emitted as `mey-button--{variant}` / `--{size}` so an
 * element can re-skin per variant. An element may replace
 * the whole implementation via `components.MeyButton`.
 */
export function MeyButton(props: MeyButtonProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyButton");
  const Impl = resolveMeyComponent<MeyButtonImplProps>(element, "MeyButton", MeyButtonImpl);
  return <Impl {...props} element={element} />;
}

function MeyButtonImpl({
  element,
  variant = "default",
  size = "default",
  href,
  className,
  style,
  children,
  ...rest
}: MeyButtonImplProps) {
  const theme = useMeyElementTheme(element);
  const classes = ["mey-button", `mey-button--${variant}`, `mey-button--${size}`, className]
    .filter(Boolean)
    .join(" ");
  const merged: CSSProperties = { ...theme.vars, ...style };

  if (href) {
    return (
      <a
        href={href}
        className={classes}
        style={merged}
        data-mey-button
        data-element={element}
        data-variant={variant}
        data-size={size}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      className={classes}
      style={merged}
      data-mey-button
      data-element={element}
      data-variant={variant}
      data-size={size}
      {...rest}
    >
      {children}
    </button>
  );
}
