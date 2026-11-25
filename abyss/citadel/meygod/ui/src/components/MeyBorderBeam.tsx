import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyBaseProps } from "../types";

export interface MeyBorderBeamProps extends MeyBaseProps {
  /** Beam color. Defaults to `--color-accent`. */
  color?: string;
  /** Seconds per revolution. Default 4. */
  duration?: number;
  /** Corner radius. Defaults to the token radius. */
  radius?: string | number;
  children?: ReactNode;
}

/**
 * MeyBorderBeam — a pure-CSS animated border beam.
 *
 * No `motion` dependency and no canvas: a conic-gradient sweep driven by the
 * `--mey-beam-angle` registered custom property (see `styles/ui.css`). Honors
 * the motion gate — the parent `[data-mey-motion="off"]` kills the animation.
 */
export function MeyBorderBeam({
  brand,
  color,
  duration = 4,
  radius,
  cssVars,
  className,
  style,
  children,
}: MeyBorderBeamProps) {
  const vars = {
    ...(color ? { "--mey-beam-color": color } : {}),
    ...(duration ? { "--mey-beam-duration": `${duration}s` } : {}),
    ...cssVars,
  } as CSSProperties;

  return (
    <div
      data-mey-border-beam
      data-mey-brand={brand ?? undefined}
      className={cn("relative", className)}
      style={{ borderRadius: radius ?? "var(--mey-radius-lg)", ...vars, ...style }}
    >
      <span className="mey-border-beam mey-animated" aria-hidden />
      {children}
    </div>
  );
}
