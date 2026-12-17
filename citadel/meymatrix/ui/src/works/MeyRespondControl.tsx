"use client";

import type { CSSProperties } from "react";
import { cn } from "../cn";
import "./works.css";

export interface MeyRespondControlProps {
  /** Whether the current hero has already responded. */
  responded: boolean;
  disabled?: boolean;
  /** Called with the next responded state on press. Absent = display only. */
  onToggle?: (next: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyRespondControl — the one-press "I'll answer this" toggle for a Call
 * opportunity. A real toggle button (`aria-pressed`); the caller owns the
 * responders table and writes on `onToggle`.
 */
export function MeyRespondControl({ responded, disabled = false, onToggle, className, style }: MeyRespondControlProps) {
  return (
    <button
      type="button"
      className={cn("mey-works-respond", className)}
      style={style}
      data-mey-respond-control
      data-responded={responded ? "true" : undefined}
      aria-pressed={responded}
      disabled={disabled}
      onClick={() => onToggle?.(!responded)}
    >
      {responded ? "Responded" : "Respond"}
    </button>
  );
}
