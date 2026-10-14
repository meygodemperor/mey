import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";

export interface MeyThemeScopeProps {
  /** Brand/emblem key — applied as `data-mey-brand`. */
  brand?: string;
  /** Brand token overrides (cssVars) applied to the scope. */
  brandVars?: CSSProperties;
  /** Motion policy — applied as `data-mey-motion`. */
  motion?: "auto" | "full" | "calm" | "off";
  className?: string;
  children: ReactNode;
}

/**
 * MeyThemeScope — a scoped brand + token surface for previewing primitives.
 *
 * Used by the explorer canvas and the brand matrix. Never touches `:root`; all
 * tokens are scoped to this element so previews can't leak into the host app.
 */
export function MeyThemeScope({ brand, brandVars, motion, className, children }: MeyThemeScopeProps) {
  return (
    <div
      data-mey-brand={brand}
      data-mey-motion={motion}
      className={cn("mey-theme-scope", className)}
      style={brandVars}
    >
      {children}
    </div>
  );
}
