"use client";

import { cn, type MeyCardProps } from "@meygod/core";
import { getBrand } from "@meygod/core";
import "../../styles/card.css";

/**
 * MeyVanguardCard — MeyVanguard's MeyCard re-build.
 *
 * The rally-poster card: same frame vocabulary as `MeyVanguardTablet` (gradient
 * surface, pink top hairline, inset + outer glow) but with NO friezes — the
 * tablet's look, without its text. Owns its styles (side-effect import), so it
 * renders anywhere with no consumer CSS import.
 */
export default function MeyVanguardCard({ brand = "vanguard", className, style, children }: MeyCardProps) {
  const v = getBrand(brand);

  return (
    <div
      data-brand={brand}
      className={cn("mey-card", "mey-card--vanguard", className)}
      style={{ ...v.cssVars, ...style }}
    >
      {children}
    </div>
  );
}
