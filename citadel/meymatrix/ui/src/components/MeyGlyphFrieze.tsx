"use client";

import { useEffect, useState } from "react";
import { MeyGlyph } from "../glyphs/MeyGlyph";
import { MEY_GLYPH_ELEMENTS } from "../glyphs/paths";
import type { MeyCoreElement } from "../elements";
import "./surfaces.css";

export interface MeyGlyphFriezeProps {
  /** How many times to cycle the drawn element glyphs. Default 3. */
  repeat?: number;
  /** Cap the total number of glyphs (takes precedence over repeat). */
  count?: number;
  /** Glyph width in px. Default 14. */
  size?: number;
  /** Stroke color (currentColor). */
  color?: string;
  /** Draw a random run of glyphs instead of the fixed cycle (dividers).
   * Randomized on the client after mount, so SSR and hydration agree. */
  random?: boolean;
  /** Strip direction. Default "horizontal". */
  orientation?: "horizontal" | "vertical";
  className?: string;
}

const DRAWN: MeyCoreElement[] = MEY_GLYPH_ELEMENTS;

/**
 * MeyGlyphFrieze — a repeating strip of the drawn meymatrix element glyphs,
 * used as the engraved frieze on tablets, mini-tablets and dividers.
 * Replaces the old Egyptian-hieroglyph friezes. Undrawn glyphs are omitted,
 * never rendered as an empty slot.
 */
export function MeyGlyphFrieze({
  repeat = 3,
  count,
  size = 14,
  color,
  random = false,
  orientation = "horizontal",
  className = "",
}: MeyGlyphFriezeProps) {
  const base = Array.from({ length: repeat }).flatMap(() => DRAWN);
  const initial = count !== undefined ? base.slice(0, count) : base;
  const total = initial.length;
  const [seq, setSeq] = useState<MeyCoreElement[]>(initial);

  useEffect(() => {
    if (!random) {
      setSeq(Array.from({ length: total }, (_, i) => DRAWN[i % DRAWN.length]!));
      return;
    }
    setSeq(Array.from({ length: total }, () => DRAWN[Math.floor(Math.random() * DRAWN.length)]!));
  }, [random, total]);

  return (
    <div
      aria-hidden="true"
      className={`meycult-frieze meycult-frieze--${orientation} ${className}`}
      style={color ? { color } : undefined}
    >
      {seq.map((element, i) => (
        <span key={`${element}-${i}`} className="meycult-frieze-glyph" style={{ width: size }}>
          <MeyGlyph element={element} fluid />
        </span>
      ))}
    </div>
  );
}
