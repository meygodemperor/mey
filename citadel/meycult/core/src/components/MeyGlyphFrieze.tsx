"use client";

import { useEffect, useState } from "react";
import { MeyGlyph } from "@meymatrix/ui/glyph";
import { ELEMENTS, type MeyCoreElement } from "@meymatrix/ui/elements";
import "../../styles/tablet.css";

export interface MeyGlyphFriezeProps {
  /** How many times to cycle the twelve element glyphs. Default 3. */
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
  className?: string;
}

const TWELVE: MeyCoreElement[] = ELEMENTS.map((e) => e.id);

/**
 * MeyGlyphFrieze — a repeating strip of the twelve meymatrix element glyphs,
 * used as the engraved frieze on tablets, mini-tablets and dividers.
 * Replaces the old Egyptian-hieroglyph friezes.
 */
export default function MeyGlyphFrieze({
  repeat = 3,
  count,
  size = 14,
  color,
  random = false,
  className = "",
}: MeyGlyphFriezeProps) {
  const base = Array.from({ length: repeat }).flatMap(() => TWELVE);
  const initial = count !== undefined ? base.slice(0, count) : base;
  const [seq, setSeq] = useState<MeyCoreElement[]>(initial);

  useEffect(() => {
    if (!random) return;
    setSeq((prev) =>
      Array.from({ length: prev.length || 3 }, () => TWELVE[Math.floor(Math.random() * TWELVE.length)]),
    );
  }, [random]);

  return (
    <div
      aria-hidden="true"
      className={`meycult-frieze ${className}`}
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
