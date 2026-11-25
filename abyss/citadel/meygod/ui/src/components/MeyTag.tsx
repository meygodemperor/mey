import type { ReactNode } from "react";
import { cn } from "../cn";
import type { MeyBaseProps, MeyTone } from "../types";

export interface MeyTagProps extends MeyBaseProps {
  tone?: MeyTone;
  children: ReactNode;
}

const TONES: Record<MeyTone, string> = {
  primary: "border-accent/40 bg-accent/10 text-accent",
  secondary: "border-line bg-surface text-text",
  ghost: "border-transparent bg-transparent text-text-muted",
  danger: "border-red-500/40 bg-red-500/10 text-red-400",
  success: "border-green-500/40 bg-green-500/10 text-green-400",
  warning: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  info: "border-sky-500/40 bg-sky-500/10 text-sky-400",
  neutral: "border-line bg-panel text-text-muted",
};

/** MeyTag — a small inline label / chip. */
export function MeyTag({ brand, tone = "secondary", cssVars, className, style, children }: MeyTagProps) {
  return (
    <span
      data-mey-tag
      data-mey-brand={brand ?? undefined}
      data-tone={tone}
      className={cn(
        "mey-tag inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONES[tone],
        className
      )}
      style={{ ...cssVars, ...style }}
    >
      {children}
    </span>
  );
}
