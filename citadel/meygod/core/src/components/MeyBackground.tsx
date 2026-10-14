"use client";

import type { ReactNode } from "react";
import { MeyMatrixBackground } from "../backgrounds/MeyMatrixBackground";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";

export interface MeyBackgroundProps {
  /** Enterprise brand — selects the rain color / ambient defaults. */
  brand?: MeyEmblem;
  /** Override the brand default for the drifting glow orbs. */
  glow?: boolean;
  /** Override the brand default rain color. */
  color?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * MeyBackground — the brand-aware full-viewport background proxy.
 *
 * Wraps {@link MeyMatrixBackground} and resolves the rain color + glow preset
 * from the selected enterprise brand. This is the "superinspiration"
 * backdrop: falling sacred Devanagari glyphs over a black void.
 */
export function MeyBackground(props: MeyBackgroundProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyBackground", MeyBackgroundImpl);
  return <Impl {...props} />;
}

function MeyBackgroundImpl({
  brand = "meygod",
  glow,
  color,
  children,
  className,
}: MeyBackgroundProps) {
  const v = getBrand(brand);
  return (
    <MeyMatrixBackground
      color={color ?? v.background.color}
      glow={glow ?? v.background.glow}
      className={className}
    >
      {children}
    </MeyMatrixBackground>
  );
}
