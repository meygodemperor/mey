"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@meygod/core";
import { getBrand, type MeyEmblem } from "@meygod/core";

export interface MeyVanguardTabletProps {
  brand?: MeyEmblem;
  friezeTop?: ReactNode;
  friezeBottom?: ReactNode;
  bare?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Rally frieze — the vanguard answer to hieroglyphs. */
const MEYVANGUARD_FRIEZE =
  "AWAKEN · OVERCOME · TRANSCEND · AWAKEN · OVERCOME · TRANSCEND · AWAKEN · OVERCOME · TRANSCEND";

/**
 * MeyVanguardTablet — MeyVanguard's MeyTablet re-build.
 *
 * Rally-poster frame: brutalist square corners, hammer-pink border + glow,
 * rally frieze. Same DOM contract as MeyTablet
 * (`.mey-tablet` + friezes + body) so shared CSS applies; the
 * `.mey-tablet--vanguard` modifier carries the vanguard skin.
 */
export default function MeyVanguardTablet({
  brand = "vanguard",
  friezeTop,
  friezeBottom,
  bare = false,
  className,
  style,
  children,
}: MeyVanguardTabletProps) {
  const v = getBrand(brand);

  return (
    <section
      data-brand={brand}
      className={cn("mey-tablet", "mey-tablet--vanguard", className)}
      style={{ ...v.cssVars, ...style }}
    >
      {!bare && (
        <div
          className="mey-tablet-frieze mey-tablet-frieze--top mey-tablet-frieze--vanguard"
          aria-hidden="true"
        >
          {friezeTop ?? MEYVANGUARD_FRIEZE}
        </div>
      )}
      <div className="mey-tablet-body">{children}</div>
      {!bare && (
        <div
          className="mey-tablet-frieze mey-tablet-frieze--bottom mey-tablet-frieze--vanguard"
          aria-hidden="true"
        >
          {friezeBottom ?? MEYVANGUARD_FRIEZE}
        </div>
      )}
    </section>
  );
}
