import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";

export type MeyButtonSize = "sm" | "md" | "lg";

/** Visual weight of a button — independent of the enterprise brand. */
export type MeyButtonTone = "primary" | "secondary" | "ghost" | "danger";

export interface MeyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Enterprise brand — selects the token set / identity. */
  brand?: MeyEmblem;
  size?: MeyButtonSize;
  /** Visual weight. Default "secondary". A brand may re-skin each tone. */
  tone?: MeyButtonTone;
  /** Render an anchor instead of a button when `href` is provided. */
  href?: string;
  children: ReactNode;
}

const SIZES: Record<MeyButtonSize, string> = {
  sm: "px-5 py-2 text-xs",
  md: "px-8 py-3 text-sm",
  lg: "px-10 py-4 text-base",
};

const TONES: Record<MeyButtonTone, string> = {
  primary: "border-transparent bg-accent text-white hover:opacity-90",
  secondary: "border-line bg-accent/10 text-text hover:bg-accent/20 hover:glow-accent",
  ghost: "border-transparent bg-transparent text-text-muted hover:text-text",
  danger: "border-transparent bg-red-600 text-white hover:opacity-90",
};

/**
 * MeyButton — the brand-aware button proxy.
 *
 * All enterprise identity comes from the brand's tokens (accent, line, glow),
 * applied here as CSS custom properties so the shared markup stays identical
 * across enterprises. `tone` picks the visual weight; each is also emitted as a
 * `mey-button--{tone}` (and `--{size}`) class so a brand can re-skin per tone.
 * A brand may replace this whole implementation.
 */
export function MeyButton(props: MeyButtonProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyButton", MeyButtonImpl);
  return <Impl {...props} />;
}

function MeyButtonImpl({
  brand = "meygod",
  size = "md",
  tone = "secondary",
  href,
  children,
  className,
  ...props
}: MeyButtonProps) {
  const v = getBrand(brand);

  const classes = cn(
    "mey-button inline-flex items-center justify-center gap-2 rounded-lg border font-heading uppercase tracking-wider transition-all",
    TONES[tone],
    SIZES[size],
    `mey-button--${tone}`,
    `mey-button--${size}`,
    className
  );

  const style = { ...v.cssVars } as CSSProperties;

  if (href) {
    return (
      <a href={href} className={classes} style={style} data-brand={brand}>
        {children}
      </a>
    );
  }

  return (
    <button className={classes} style={style} data-brand={brand} {...props}>
      {children}
    </button>
  );
}
