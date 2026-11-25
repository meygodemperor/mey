import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyBaseProps } from "../types";

export interface MeyCardProps extends MeyBaseProps {
  children: ReactNode;
  /** Adds hover affordance for clickable cards. */
  interactive?: boolean;
}

/**
 * MeyCard — the generic surface panel every brand re-skins.
 *
 * Brand-agnostic: no friezes, just the frame. Core's `MeyCard` proxy passes the
 * brand's `cssVars` and a `mey-card--{brand}` modifier; a brand may replace the
 * whole implementation via `components.MeyCard`.
 */
export function MeyCard({
  brand,
  interactive,
  cssVars,
  className,
  style,
  children,
}: MeyCardProps) {
  return (
    <div
      data-mey-card
      data-mey-brand={brand ?? undefined}
      className={cn(
        "mey-card rounded-lg border border-line bg-surface/60 p-6",
        interactive && "transition-colors hover:border-accent",
        brand && `mey-card--${brand}`,
        className
      )}
      style={{ ...cssVars, ...style }}
    >
      {children}
    </div>
  );
}

export type MeyCardStyle = CSSProperties;
