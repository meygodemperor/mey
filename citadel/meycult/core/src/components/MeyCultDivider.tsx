export interface MeyCultDividerProps {
  /** Hieroglyphs rendered between the hairlines. */
  glyph?: string;
  color?: string;
}

/**
 * MeyCultDivider — structural pacing between cult sections: gradient
 * hairlines flanking a small hieroglyph mark. Zero layout weight beyond
 * its own rhythm.
 */
export default function MeyCultDivider({ glyph = "𓂀 𓆣 ☥", color = "#6b5d00" }: MeyCultDividerProps) {
  return (
    <div className="meycult-divider" role="separator" aria-hidden="true">
      <span className="meycult-divider-rule" />
      <span className="meycult-divider-glyph" style={{ color }}>
        {glyph}
      </span>
      <span className="meycult-divider-rule" />
    </div>
  );
}
