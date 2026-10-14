"use client";

import type { CSSProperties } from "react";

/** Enough steps that each stair is subpixel even at export sizes, so the
 * 45° extrusion walls read smooth instead of stepped. */
export function meyChiselSteps(depth: number): number {
  return Math.max(24, Math.round(depth * 500));
}

export interface MeyChiselLayersProps {
  /** Exact text duplicated on every layer — must match the face text. */
  text: string;
  /** Total diagonal depth in em. */
  depth: number;
  /** Layer fill (the chisel color). */
  color?: string;
  style?: CSSProperties;
}

/**
 * Bordered duplicates of the same text, translated diagonally and
 * aria-hidden — starting at t=0 (the exact base silhouette) so the chisel
 * continues the border with no ring-only band and no coverage notch. Each
 * copy carries the full border + fill styling (inherited from the mark
 * root), so their union is the *bordered* silhouette extruded — face,
 * border and side walls stay one contiguous mass and the top connects.
 * Must render inside the positioned mark root, before the face layer.
 */
export function MeyChiselLayers({ text, depth, color, style }: MeyChiselLayersProps) {
  if (depth <= 0) return null;
  const steps = meyChiselSteps(depth);
  const layers = [];
  for (let i = 0; i <= steps; i++) {
    const t = ((i / steps) * depth).toFixed(4);
    layers.push(
      <span
        key={i}
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          transform: `translate(${t}em, ${t}em)`,
          color,
          ...style,
        }}
      >
        {text}
      </span>,
    );
  }
  return <>{layers}</>;
}
