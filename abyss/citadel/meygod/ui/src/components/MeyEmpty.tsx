import type { ReactNode } from "react";
import { cn } from "../cn";
import type { MeyBaseProps } from "../types";

export interface MeyEmptyProps extends MeyBaseProps {
  title?: string;
  description?: ReactNode;
  /** Illustration / icon slot. */
  icon?: ReactNode;
  /** Primary action slot. */
  action?: ReactNode;
  /** Fill a padded block. Default true. */
  block?: boolean;
}

/** MeyEmpty — the standard "no data yet" state. */
export function MeyEmpty({
  brand,
  title = "Nothing here yet",
  description,
  icon,
  action,
  block = true,
  cssVars,
  className,
  style,
}: MeyEmptyProps) {
  return (
    <div
      data-mey-empty
      data-mey-brand={brand ?? undefined}
      className={cn(
        "mey-empty flex flex-col items-center gap-3 rounded-lg border border-dashed border-line text-center",
        block && "px-6 py-10",
        className
      )}
      style={{ ...cssVars, ...style }}
    >
      {icon && <span className="text-text-muted/70">{icon}</span>}
      <span className="text-sm font-heading uppercase tracking-wider text-text">{title}</span>
      {description && <p className="max-w-prose text-sm text-text-muted">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
