"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

interface AnimatedRainbowTextProps extends React.ComponentPropsWithoutRef<"span"> {
  shimmerWidth?: number;
}

/**
 * Shine sweep masked to the glyphs: the overlay renders the same text with
 * a transparent fill and the white shine as a background clipped to the
 * text, so the sweep only ever appears on the letterforms — never as a
 * rectangle. Mirrors MeyBuddy's AnimatedShinyText bg-clip-text pattern.
 */
export function AnimatedRainbowText({
  children,
  className,
  shimmerWidth = 240,
  ...props
}: AnimatedRainbowTextProps) {
  return (
    <span
      style={{ "--shiny-width": `${shimmerWidth}px` } as CSSProperties}
      className={cn("relative inline-flex overflow-hidden", "isolate", className)}
      {...props}
    >
      <span className="relative z-10 inline-flex">{children}</span>
      <span
        aria-hidden
        className="shine-mask pointer-events-none absolute inset-0 z-20 inline-flex"
        style={
          {
            backgroundImage: `linear-gradient(100deg, transparent 30%, rgba(255,255,255,0.0) 38%, rgba(255,255,255,0.9) 46%, rgba(255,255,255,1) 50%, rgba(255,255,255,0.9) 54%, rgba(255,255,255,0.0) 62%, transparent 70%)`,
          } as CSSProperties
        }
      >
        {children}
      </span>
    </span>
  );
}
