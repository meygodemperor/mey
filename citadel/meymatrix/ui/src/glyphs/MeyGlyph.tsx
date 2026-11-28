"use client";

import type { CSSProperties } from "react";
import type { MeyCoreElement } from "../elements";
import { GLYPH_STROKE, GLYPH_VIEW_BOX, glyphSpec } from "./paths";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { isMeyCoreElement } from "../elements";

export interface MeyGlyphProps {
  /** The element to render. Falls back to the MeyProvider default. */
  element?: MeyCoreElement;
  /** Glyph width in px — the em square scales uniformly. */
  size?: number;
  /** Fill the parent width instead of a fixed size. */
  fluid?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** MeyGlyph — one hand-drawn element glyph, stroked in the ambient color.
 * Geometry resolves from the element. */
export function MeyGlyph({
  element: elementProp,
  size = 120,
  fluid = false,
  label,
  className,
  style,
}: MeyGlyphProps) {
  const ctx = useMeyElement();
  const element = resolveMeyElement(elementProp, ctx, "MeyGlyph");
  if (!isMeyCoreElement(element)) {
    throw new Error(`MeyGlyph: "${element}" is a wordmark-only element — no glyph geometry.`);
  }
  return (
    <div
      className={["mey-glyph", className].filter(Boolean).join(" ")}
      data-element={element}
      style={{
        ...(fluid ? { width: "100%" } : { width: size }),
        maxWidth: "100%",
        aspectRatio: "1 / 1",
        ...style,
      }}
      role="img"
      aria-label={label ?? `Mey${element} glyph`}
    >
      <svg viewBox={GLYPH_VIEW_BOX} width="100%" height="100%">
        <path
          d={glyphSpec(element)}
          fill="none"
          stroke="currentColor"
          strokeWidth={GLYPH_STROKE}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
