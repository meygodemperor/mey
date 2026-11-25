"use client";

import type { CSSProperties } from "react";
import { GLYPHS, GLYPH_STROKE, MEY_GLYPH_ELEMENTS } from "../../glyphs/paths";
import { elementAccent } from "../../brand/MeyMode";
import { MeyAxialNavImpl, type MeyAxialNavImplProps } from "../../nav/MeyAxialNav";

/**
 * MeyAgencyNav — agency's MeyAxialNav re-build, in MeyAgency voice.
 *
 * The whole structure is the shared `MeyAxialNavImpl` (god-shrine-exact
 * geometry); all voice lives in `nav/voices.css` under
 * `.mey-axial-nav--fire` (transplanted class-for-class from
 * `meycult/core/styles/theme.css` .meycult-shrinav). This module adds only
 * the engraved glyph-frieze feed: the drawn mey element glyphs as one SVG
 * strip, repeated edge to edge by the bar's pseudo-elements. Undrawn glyphs
 * are omitted so the feed never carries an empty slot.
 */

const NAV_FRIEZE_SVG = (() => {
  let cached: string | undefined;
  return () => {
    if (cached) return cached;
    const em = 1000;
    const stroke = elementAccent("fire");
    const elements = MEY_GLYPH_ELEMENTS;
    const paths = elements
      .map(
        (element, i) =>
          `<g transform="translate(${i * em},0)"><path d="${GLYPHS[element]}" fill="none" stroke="${stroke}" stroke-width="${GLYPH_STROKE}" stroke-linecap="round" stroke-linejoin="round"/></g>`,
      )
      .join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${elements.length * em} ${em}">${paths}</svg>`;
    cached = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    return cached;
  };
})();

export function MeyAgencyNav({ className, ...props }: MeyAxialNavImplProps) {
  return (
    // Frieze feed: the SVG glyph strip rides a CSS var down into the bar's
    // pseudo-elements (see voices.css). The span is zero-size — the header
    // is fixed, so layout is untouched; the var inherits through.
    <span style={{ "--mey-frieze-svg": NAV_FRIEZE_SVG() } as CSSProperties}>
      <MeyAxialNavImpl {...props} className={className} />
    </span>
  );
}
