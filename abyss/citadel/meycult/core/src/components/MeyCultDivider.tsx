import MeyGlyphFrieze from "./MeyGlyphFrieze";

export interface MeyCultDividerProps {
  /** Stroke color of the glyph mark. */
  color?: string;
}

/**
 * MeyCultDivider — structural pacing between cult sections: gradient
 * hairlines flanking a short run of mey glyphs (randomized per mount).
 * Zero layout weight beyond its own rhythm.
 */
export default function MeyCultDivider({ color = "#6b5d00" }: MeyCultDividerProps) {
  return (
    <div className="meycult-divider" role="separator" aria-hidden="true">
      <span className="meycult-divider-rule" />
      <span className="meycult-divider-glyph">
        <MeyGlyphFrieze count={5} size={14} color={color} random />
      </span>
      <span className="meycult-divider-rule" />
    </div>
  );
}
