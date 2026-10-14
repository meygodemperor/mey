import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyBaseProps, MeyAsLink, MeySize, MeyTone } from "../types";

export type MeyButtonSize = MeySize;
export type MeyButtonTone = MeyTone;

export interface MeyButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    MeyBaseProps,
    MeyAsLink {
  size?: MeySize;
  /** Visual weight. Default "secondary". Brands may re-skin each tone. */
  tone?: MeyTone;
  children: ReactNode;
}

const SIZES: Record<MeySize, string> = {
  sm: "px-5 py-2 text-xs",
  md: "px-8 py-3 text-sm",
  lg: "px-10 py-4 text-base",
};

const TONES: Record<MeyTone, string> = {
  primary: "border-transparent bg-accent text-white hover:opacity-90",
  secondary: "border-line bg-accent/10 text-text hover:bg-accent/20 hover:glow-accent",
  ghost: "border-transparent bg-transparent text-text-muted hover:text-text",
  danger: "border-transparent bg-red-600 text-white hover:opacity-90",
  success: "border-transparent bg-green-600 text-white hover:opacity-90",
  warning: "border-transparent bg-amber-500 text-black hover:opacity-90",
  info: "border-transparent bg-sky-600 text-white hover:opacity-90",
  neutral: "border-line bg-surface text-text hover:border-accent",
};

/**
 * MeyButton — the brand-agnostic button primitive.
 *
 * Pure and registry-free: it resolves no enterprise. Core's `MeyButton` proxy
 * supplies the brand's `cssVars`/implementation. Every visual weight is also
 * emitted as `mey-button--{tone}` / `--{size}` so a brand can re-skin per tone.
 */
export function MeyButton({
  brand,
  size = "md",
  tone = "secondary",
  href,
  linkComponent,
  cssVars,
  className,
  style,
  children,
  ...props
}: MeyButtonProps) {
  const classes = cn(
    "mey-button inline-flex items-center justify-center gap-2 rounded-lg border font-heading uppercase tracking-wider transition-all",
    TONES[tone],
    SIZES[size],
    `mey-button--${tone}`,
    `mey-button--${size}`,
    className
  );

  const merged: CSSProperties = { ...cssVars, ...style };
  const dataBrand = brand ?? undefined;

  if (href) {
    const Link = linkComponent;
    if (Link) {
      return (
        <Link
          href={href}
          className={classes}
          style={merged}
          data-mey-button
          data-mey-brand={dataBrand}
          data-tone={tone}
          data-size={size}
        >
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        className={classes}
        style={merged}
        data-mey-button
        data-mey-brand={dataBrand}
        data-tone={tone}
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
      data-mey-brand={dataBrand}
      data-tone={tone}
      data-size={size}
      {...props}
    >
      {children}
    </button>
  );
}
