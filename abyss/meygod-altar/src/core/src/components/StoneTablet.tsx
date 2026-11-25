"use client";

import { cn } from "../cn";
import { BorderBeam } from "./ui/border-beam";

export interface StoneTabletProps {
  children?: React.ReactNode;
  className?: string;
  /** Animate a red border beam around the tablet's rim. */
  beam?: boolean;
  /** Overlay mode: no full-screen margins or min-height — sized to content. */
  compact?: boolean;
}

const TABLET_STYLE: React.CSSProperties = {
  background: "linear-gradient(180deg, #1a0e0e 0%, #130808 100%)",
  border: "2px solid #2a1515",
  boxShadow: "inset 0 2px 20px rgba(0,0,0,0.5), 0 0 40px rgba(255,6,6,0.08)",
};

const HAIRLINE =
  "linear-gradient(90deg, transparent, rgba(255,6,6,0.4), rgba(255,57,57,0.5), transparent)";

/**
 * A stone tablet. Default (page) mode: short content fills the screen between
 * top/bottom margins, centered vertically in the stone; long content grows
 * the tablet so it scrolls, with its rounded ends appearing at the scroll
 * extremes. `compact` drops the page margins for use as a centered overlay —
 * the slab sizes to its content. Margins are tuned so the tablet's bottom
 * clears the mobile nav bar.
 */
export function StoneTablet({
  children,
  className,
  beam = false,
  compact = false,
}: StoneTabletProps) {
  return (
    <div
      className={cn(
        "flex w-full justify-center",
        compact ? "px-2" : "px-4 sm:px-6 pt-[var(--tablet-top)] pb-[var(--tablet-bottom-clear)]",
        compact ? undefined : "[--tablet-top:64px] [--tablet-bottom-clear:96px] md:[--tablet-top:64px] md:[--tablet-bottom-clear:64px]",
        className
      )}
    >
      <article
        className={cn(
          "relative flex w-full max-w-[900px] flex-col overflow-hidden rounded-t-[32px] rounded-b-[32px]",
          !compact && "min-h-[calc(100dvh-var(--tablet-top)-var(--tablet-bottom-clear))]"
        )}
        style={TABLET_STYLE}
      >
        <span
          className="pointer-events-none absolute top-0 left-[15%] right-[15%] h-px"
          style={{ background: HAIRLINE }}
        />
        <div
          className={cn(
            "relative z-10 w-full",
            compact ? "px-6 py-8 sm:px-8 sm:py-10" : "my-auto px-6 py-12 sm:px-12 sm:py-16"
          )}
        >
          {children}
        </div>
        {beam && <BorderBeam size={240} duration={8} colorFrom="#ff0606" colorTo="#ff0606" />}
      </article>
    </div>
  );
}
