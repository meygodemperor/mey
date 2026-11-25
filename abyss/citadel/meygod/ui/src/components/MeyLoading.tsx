import type { ReactNode } from "react";
import { cn } from "../cn";
import type { MeyBaseProps, MeySize } from "../types";

const SPINNER_SIZE: Record<MeySize, number> = { sm: 14, md: 22, lg: 33 };

export interface MeyLoadingProps extends MeyBaseProps {
  size?: MeySize;
  /** Optional label rendered beside the spinner. */
  label?: ReactNode;
  /** Center in a padded block. Default false. */
  block?: boolean;
}

/**
 * MeyLoading — an indeterminate spinner.
 *
 * For skeleton placeholders use `MeySkeleton`; for empty/failed states use
 * `MeyEmpty` / `MeyError`.
 */
export function MeyLoading({ brand, size = "md", label, block, cssVars, className, style }: MeyLoadingProps) {
  const px = SPINNER_SIZE[size];
  return (
    <span
      role="status"
      aria-live="polite"
      data-mey-loading
      data-mey-brand={brand ?? undefined}
      className={cn("inline-flex items-center gap-2 text-text-muted", block && "w-full justify-center py-10", className)}
      style={{ ...cssVars, ...style }}
    >
      <span className="mey-spinner" style={{ width: px, height: px }} aria-hidden />
      {label ? <span className="text-sm">{label}</span> : <span className="sr-only">Loading</span>}
    </span>
  );
}
