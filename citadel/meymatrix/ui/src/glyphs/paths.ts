/** Hand-drawn glyph paths — originally generated from /mey/abyss/glyphs.svg,
 * hand-maintained since: new elements append their entry here by hand
 * (see ELEMENT-CREATION.md). Edit freely; keep the em-square coords.
 * Local coords: em square 0..1000, baseline y=800, cap y=200.
 * Rendered as GLYPH_STROKE-unit strokes (fill none, round caps/joins).
 * Empty strings are undrawn — they fill in as each glyph lands. *
 * Canonical element names; the shapes are still the original hand drawings
 * until the new glyph set lands. */
import { ELEMENTS, type MeyCoreElement } from "../elements";

/** Shared glyph viewBox — the 1000-UPM em square. */
export const GLYPH_VIEW_BOX = "0 0 1000 1000" as const;

/** Stroke weight the glyphs were drawn at, in viewBox units. */
export const GLYPH_STROKE = 60;

export const GLYPHS: Record<MeyCoreElement, string> = {
  fire: "M120 801.853 L500 200 L880.454 800 Z",
  earth: "M120 802.23 L500 200 L880 802.23 M120 198.601 L500 800 L880 198.601",
  water: "M115.526 800 L500 666.442 L880 803.643 M500 666.442 L601.822 200 L880 301.797",
  air: "M200.695 200 L800 802.23 M800 202.842 L203.522 800 M501.761 501.421 L500 100",
  sun: "M500 156.618 L797.378 671.691 L202.622 671.691 Z M500 843.382 L202.622 328.309 L797.378 328.309 Z",
  abyss: "M120 500 L294.694 300 L880 798.111 M120.859 800 L275.958 600 C275.958 600 484.271 940.554 673.043 700 C908.464 400 500 100 500 100",
  sky: "M354.561 352.65 L647.28 653.312 M650.393 346.154 L354.276 655.402 M500 300 L500 700 M300 500 L700 500",
  shadow: "M500 800 L500 100 M500 800 C500 800 509.309 335.008 880 327.517 M500 800 C500 800 490.691 335.008 120 327.517",
  cross: "M452.835 883 L452.835 83 M153 336.131 L752.835 336.131",
  lightning: "M617.411 83 L465.999 436.928 L665.999 533.81 L506.689 883",
  delta: "M500 180 L860 800 L140 800 Z M500 380 L680 720 L320 720 Z",
  halo: "M570 170 a70 70 0 1 1 -140 0 a70 70 0 1 1 140 0 M500 240 L500 300 M340 300 L660 300 L610 370 L390 370 Z M390 370 L610 370 M300 380 L300 680 M700 380 L700 680 M300 680 L700 680 M340 690 L660 690 L700 770 L300 770 Z M500 770 L500 845",
  tree: "M400 200.209 C400 145.096 445.058 100.418 500.639 100.418 C556.221 100.418 601.279 145.096 601.279 200.209 C601.279 255.322 556.221 300 500.639 300 C445.058 300 400 255.322 400 200.209 Z M500 300 L500 800 M200.576 800 L500 500 L801.968 800",
  wheel: "M203.175 500.306 C203.175 334.174 336.701 199.497 501.414 199.497 C666.126 199.497 799.653 334.174 799.653 500.306 C799.653 666.438 666.126 801.115 501.414 801.115 C336.701 801.115 203.175 666.438 203.175 500.306 Z M200.347 198.885 L799.653 801.115 M799.653 201.727 L203.175 798.885 M501.414 100.306 L501.414 900.306 M101.414 500.306 L901.414 500.306",
  style: "",
  ember: "M500 200 L800 350 L800 650 L500 800 L200 650 L200 350 Z M500 340 L660 435 L660 565 L500 660 L340 565 L340 435 Z M380 575 L620 575 L575 645 L425 645 Z M460 600 L460 630 M500 605 L500 638 M540 600 L540 630",
  coin: "M500 200 m-300 0 a300 300 0 1 0 600 0 a300 300 0 1 0 -600 0 M500 290 m-210 0 a210 210 0 1 0 420 0 a210 210 0 1 0 -420 0 M735 500 L780 500 M666 666 L698 698 M500 735 L500 780 M334 666 L302 698 M265 500 L220 500 M334 334 L302 302 M500 265 L500 220 M666 334 L698 302",
};

export function glyphSpec(element: MeyCoreElement): string {
  return GLYPHS[element];
}

export function isGlyphDrawn(element: MeyCoreElement): boolean {
  return GLYPHS[element] !== "";
}

/** Elements with a drawn glyph — the frieze feed skips the rest. */
export const MEY_GLYPH_ELEMENTS: MeyCoreElement[] = ELEMENTS.map((e) => e.id).filter(isGlyphDrawn);
