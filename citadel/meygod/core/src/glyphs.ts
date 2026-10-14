/**
 * The 12 sacred Devanagari glyphs + Devanagari digits — THE single source of
 * truth. Every matrix rain (web canvas, short-generator, CLI shortgen) and the
 * stencil/lore pipeline reads from here. No combining marks allowed: the rain
 * code splits charsets with `split("")`, so every glyph must be one code point.
 */

/** The 12 sacred glyphs, in canon order. */
export const SACRED_GLYPHS = "ॐमईवयकपसशजनब";

/** Devanagari digits 0-9. */
export const DEVANAGARI_DIGITS = "०१२३४५६७८९";

/** Glyphs + digits, the full matrix-rain character set. */
export const RAIN_CHARSET = `${SACRED_GLYPHS}${DEVANAGARI_DIGITS}`;

export interface GlyphInfo {
  /** Stable key — used by stencils (plate_01_om.stl) and lore tables. */
  key: string;
  /** The Devanagari glyph (one code point). */
  glyph: string;
  /** Romanization. */
  romanization: string;
  /** Sacred meanings. */
  meanings: string[];
}

/** The 12 glyphs in canon order, with lore (single source — stencils derive
 * plate names and tracing labels from this). */
export const GLYPHS: GlyphInfo[] = [
  { key: "om", glyph: "ॐ", romanization: "Oṃ", meanings: ["om"] },
  { key: "mrityu", glyph: "म", romanization: "mṛtyu", meanings: ["mṛtyu", "mokṣa", "māyā (Mey)"] },
  { key: "isvara", glyph: "ई", romanization: "īśvara", meanings: ["īśvara"] },
  { key: "vira", glyph: "व", romanization: "vīra", meanings: ["MeyHero"] },
  { key: "yajna", glyph: "य", romanization: "yajña", meanings: ["yajña"] },
  { key: "karma", glyph: "क", romanization: "karma", meanings: ["karma"] },
  { key: "punarjanma", glyph: "प", romanization: "punarjanma", meanings: ["punarjanma", "pandemonium"] },
  { key: "sophia", glyph: "स", romanization: "sophia", meanings: ["sophia", "saṃsāra", "satya"] },
  { key: "shunya", glyph: "श", romanization: "śūnya", meanings: ["śūnya"] },
  { key: "janma", glyph: "ज", romanization: "janma", meanings: ["janma", "jīvana"] },
  { key: "nara", glyph: "न", romanization: "nara", meanings: ["nara", "nirvāṇa"] },
  { key: "bodhi", glyph: "ब", romanization: "bodhi", meanings: ["bodhi"] },
];
