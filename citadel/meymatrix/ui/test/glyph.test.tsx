import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ELEMENTS } from "../src/elements";
import { MeyProvider } from "../src/provider/MeyProvider";
import { MeyGlyph } from "../src/glyphs/MeyGlyph";
import { GLYPHS, GLYPH_STROKE, GLYPH_VIEW_BOX, glyphSpec, isGlyphDrawn } from "../src/glyphs";

describe("GLYPHS", () => {
  it("covers exactly the twelve elements", () => {
    expect(Object.keys(GLYPHS).sort()).toEqual(ELEMENTS.map((e) => e.id).sort());
  });

  it("holds all twelve landed glyphs as local stroke data", () => {
    for (const e of ELEMENTS) {
      expect(GLYPHS[e.id].length, e.id).toBeGreaterThan(0);
      expect(isGlyphDrawn(e.id), e.id).toBe(true);
      expect(glyphSpec(e.id), e.id).toBe(GLYPHS[e.id]);
    }
    // spot-checks against the hand drawings (em square, base 800 / cap 200)
    expect(GLYPHS.fire).toContain("M120");
    expect(GLYPHS.sun.match(/Z/g)?.length).toBe(2);
    expect(GLYPHS.tree).toContain("C");
    expect(GLYPHS.wheel).toContain("C");
  });

  it("pins the shared viewBox and stroke", () => {
    expect(GLYPH_VIEW_BOX).toBe("0 0 1000 1000");
    expect(GLYPH_STROKE).toBe(60);
  });
});

describe("MeyGlyph render", () => {
  it("strokes the element path in the ambient color", () => {
    const html = renderToStaticMarkup(<MeyGlyph element="fire" />);
    expect(html).toContain('viewBox="0 0 1000 1000"');
    expect(html).toContain('stroke="currentColor"');
    expect(html).toContain('stroke-width="60"');
    expect(html).toContain('data-element="fire"');
    expect(html).toContain('aria-label="Meyfire glyph"');
    expect(html).toContain(GLYPHS.fire);
  });

  it("sizes fixed by default, fluid on request", () => {
    expect(renderToStaticMarkup(<MeyGlyph element="sun" />)).toContain("width:120px");
    expect(renderToStaticMarkup(<MeyGlyph element="sun" size={66} />)).toContain("width:66px");
    expect(renderToStaticMarkup(<MeyGlyph element="sun" fluid />)).toContain("width:100%");
  });

  it("falls back to the provider, never guesses", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="air">
        <MeyGlyph />
      </MeyProvider>,
    );
    expect(html).toContain('data-element="air"');
    expect(() => renderToStaticMarkup(<MeyGlyph />)).toThrow();
  });
});
