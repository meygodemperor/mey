import type { ReactNode } from "react";
import { cn } from "../cn";

/** Generic hover tooltip shell — CSS-only (group-hover), no state. Content stays with the caller. */
export function Tooltip({
  children,
  content,
  className,
}: {
  children: ReactNode;
  content: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("group relative inline-block", className)}>
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-48 -translate-x-1/2 rounded-lg border border-line bg-surface p-2 text-[11px] leading-snug text-text opacity-0 shadow-xl transition-opacity group-hover:opacity-100">
        {content}
      </span>
    </span>
  );
}
