import type { CSSProperties, ReactNode } from "react";
import "./mey-status-dot.css";

export type MeyStatusTone = "success" | "warning" | "danger" | "info" | "muted";

export interface MeyStatusDotProps {
  /** Semantic tone, mapped to the L2 status tokens. */
  tone?: MeyStatusTone;
  /** Visible label beside the dot (e.g. "Lit", "Dim"). */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyStatusDot — a tone dot with an optional label, for status columns
 * (station lit/dim/dark, deploy states, service health). Tones read the
 * L2 status tokens (--mey-success/-warning/-danger/-info); muted is
 * text-muted. Presentational and server-safe.
 */
export function MeyStatusDot({ tone = "muted", children, className, style }: MeyStatusDotProps) {
  return (
    <span data-mey-statusdot data-tone={tone} className={["mey-statusdot", className].filter(Boolean).join(" ")} style={style}>
      <span className="mey-statusdot__dot" aria-hidden="true" />
      {children != null && <span className="mey-statusdot__label">{children}</span>}
    </span>
  );
}
