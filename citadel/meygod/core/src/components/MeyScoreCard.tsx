"use client";

import type { ReactNode } from "react";
import { cn } from "../cn";
import { resolveMeyComponent, type MeyEmblem } from "../brands";

export interface MeyScoreCardProps {
  /** Left rail — e.g. the day's mini seal. */
  aside?: ReactNode;
  /** The card body — the day's lights and notes. */
  children?: ReactNode;
  /** Bottom-right corner — e.g. the date. */
  footer?: ReactNode;
  /** Active brand — resolves implementation overrides. */
  brand?: MeyEmblem;
  className?: string;
}

/**
 * MeyScoreCard — one sealed day's card. A generic frame: an optional left rail
 * (the mini seal), the body, and a footer pinned to the bottom-right corner.
 * The caller supplies the trials content.
 */
export function MeyScoreCard(props: MeyScoreCardProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyScoreCard", MeyScoreCardImpl);
  return <Impl {...props} />;
}

function MeyScoreCardImpl({ aside, children, footer, className }: MeyScoreCardProps) {
  return (
    <li className={cn("landing-card p-4", className)}>
      <div className="flex items-stretch gap-3 sm:gap-5">
        {aside && <div className="flex w-[132px] shrink-0 items-center sm:w-[188px]">{aside}</div>}
        <div className="flex min-w-0 flex-1 flex-col">
          {children}
          {footer && (
            <div className="mt-auto pt-3 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
              {footer}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
