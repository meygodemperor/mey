"use client";

import type { CSSProperties } from "react";
import { cn, getBrand, type MeyButtonProps } from "@meygod/core";
import "../../styles/button.css";

export type MeyVanguardButtonProps = MeyButtonProps;

/**
 * MeyVanguardButton — MeyVanguard's MeyButton re-build.
 *
 * The rally-poster button: a compact pill with primary / secondary / ghost /
 * danger tones. Type is smaller than the base button and the shape is a full
 * pill, matching the movement's stamps rather than the stock control. A brand
 * may replace it via `components.MeyButton`; this IS that override for
 * `vanguard`.
 */
export default function MeyVanguardButton({
  brand = "vanguard",
  size = "md",
  tone = "secondary",
  href,
  children,
  className,
  ...props
}: MeyButtonProps) {
  const v = getBrand(brand);

  const classes = cn(
    "mey-button",
    "mey-button--vanguard",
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
