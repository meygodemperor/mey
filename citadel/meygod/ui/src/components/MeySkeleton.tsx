import type { CSSProperties } from "react";
import { cn } from "../cn";
import type { MeyBaseProps } from "../types";

export interface MeySkeletonProps extends MeyBaseProps {
  /** Width (any CSS length). Default "100%". */
  width?: string | number;
  /** Height (any CSS length). Default "1em". */
  height?: string | number;
  /** Corner radius override. Defaults to the token radius. */
  radius?: string | number;
  /** Render as a circle (ignores `radius`). */
  circle?: boolean;
}

/**
 * MeySkeleton — loading placeholder.
 *
 * NOTE: `MeySkeleton` means *loading UI*, never the app shell (that is
 * `MeyShell`). Do not reuse this name for layout.
 */
export function MeySkeleton({
  brand,
  width = "100%",
  height = "1em",
  radius,
  circle,
  cssVars,
  className,
  style,
}: MeySkeletonProps) {
  const resolved: CSSProperties = {
    width,
    height,
    borderRadius: circle ? "var(--mey-radius-full)" : radius ?? "var(--mey-radius-sm)",
    ...cssVars,
    ...style,
  };

  return (
    <span
      aria-hidden
      data-mey-skeleton
      data-mey-brand={brand ?? undefined}
      className={cn("mey-skeleton block", className)}
      style={resolved}
    />
  );
}

/** A stack of skeleton lines for text blocks. */
export interface MeySkeletonTextProps extends MeyBaseProps {
  lines?: number;
  /** Last line width, as a percentage. */
  lastLineWidth?: string;
}

export function MeySkeletonText({
  brand,
  lines = 3,
  lastLineWidth = "66%",
  cssVars,
  className,
  style,
}: MeySkeletonTextProps) {
  return (
    <span
      data-mey-skeleton-text
      data-mey-brand={brand ?? undefined}
      className={cn("flex flex-col gap-2", className)}
      style={{ ...cssVars, ...style }}
    >
      {Array.from({ length: Math.max(1, lines) }, (_, i) => (
        <MeySkeleton
          key={i}
          brand={brand}
          height="0.85em"
          width={i === lines - 1 ? lastLineWidth : "100%"}
        />
      ))}
    </span>
  );
}
