"use client";

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";

/** Visual variant — upstream shadcn's vocabulary. Closed: elements re-skin members, never add. */
export type MeyButtonVariant = "default" | "destructive" | "secondary" | "outline" | "ghost" | "link";

export type MeyButtonSize = "default" | "sm" | "lg" | "icon";

export interface MeyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Element brand — selects tokens/implementation. Falls back to MeyProvider. */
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

const BASE =
  "mey-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--btn-radius,0.375rem)] text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

/** Upstream shadcn's variant classes verbatim — the theme's tokens do the coloring. */
const VARIANTS: Record<MeyButtonVariant, string> = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
  ghost: "hover:bg-accent hover:text-accent-foreground",
  link: "text-primary underline-offset-4 hover:underline",
};

/** shadcn's size classes verbatim. Shared with element overrides. */
export const MEY_BUTTON_SIZES: Record<MeyButtonSize, string> = {
  default: "h-9 px-4 py-2",
  sm: "h-8 rounded-md px-3 text-xs",
  lg: "h-10 rounded-md px-8",
  icon: "h-9 w-9",
};

/**
 * MeyButton — the element-aware button proxy.
 *
 * The fallback IS shadcn's button: identical classes, inheriting the
 * host's ambient tokens — it spreads NO theme vars and is never tinted by
 * element. Every variant/size is also emitted as `mey-button--{variant}` /
 * `--{size}` so an element can re-skin per variant. An element may replace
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
  const classes = [BASE, VARIANTS[variant], MEY_BUTTON_SIZES[size], `mey-button--${variant}`, `mey-button--${size}`, className]
    .filter(Boolean)
    .join(" ");
  const merged: CSSProperties = { ...style };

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
