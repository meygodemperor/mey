/** The Mey elements — the identity axis of @meymatrix/ui.
 *
 * An element is the canonical answer to "which eye": every MeyEye, glyph and
 * emblem resolves its geometry from exactly one of these. Accents are
 * hand-authored in this table (surveyed from the source artwork); the
 * geometry codegen reads paths only, never colors.
 */
/** The core elements — the elements with full geometry (emblem, glyph) and a
 * theme. `style` is an extra geometry element: it has an emblem, glyph and
 * theme, but no seat in the MeyGateway mandala. */
export type MeyCoreElement =
  | "fire"
  | "air"
  | "water"
  | "earth"
  | "sun"
  | "sky"
  | "abyss"
  | "cross"
  | "shadow"
  | "lightning"
  | "wheel"
  | "tree"
  | "style"
  | "delta"
  | "halo"
  | "ember"
  | "quill"
  | "burst"
  | "orbit";

/** Wordmark-only elements — real elements (their own title) that carry NO
 * geometry or theme of their own. `way` = MeyGateway. */
export const MEY_WORDMARK_ONLY_ELEMENTS = ["way"] as const;
export type MeyWordmarkOnlyElement = (typeof MEY_WORDMARK_ONLY_ELEMENTS)[number];

/** Every element — the core geometry set plus the wordmark-only ones. */
export type MeyElement = MeyCoreElement | MeyWordmarkOnlyElement;

export interface MeyElementMeta {
  id: MeyCoreElement;
  label: string;
  /** Accent for the element's emblem surround, theme and wordmark. */
  accent: string;
}

export const ELEMENTS: MeyElementMeta[] = [
  { id: "fire", label: "Fire", accent: "#ffe600" },
  { id: "air", label: "Air", accent: "#22e06a" },
  { id: "water", label: "Water", accent: "#0066ff" },
  { id: "earth", label: "Earth", accent: "#cc00ff" },
  { id: "sun", label: "Sun", accent: "#ff4400" },
  { id: "sky", label: "Sky", accent: "#44ffff" },
  { id: "abyss", label: "Abyss", accent: "#ff0066" },
  { id: "cross", label: "Cross", accent: "#ff0606" },
  { id: "shadow", label: "Shadow", accent: "#990000" },
  { id: "lightning", label: "Lightning", accent: "#f9c440" },
  { id: "wheel", label: "Wheel", accent: "#6c004b" },
  { id: "tree", label: "Tree", accent: "#00a86b" },
  { id: "style", label: "Style", accent: "#6610f2" },
  { id: "delta", label: "Delta", accent: "#0070f3" },
  { id: "halo", label: "Halo", accent: "#ffa92e" },
  { id: "ember", label: "Ember", accent: "#ff5a1f" },
  { id: "quill", label: "Quill", accent: "#e8a317" },
  { id: "burst", label: "Burst", accent: "#ffb800" },
  { id: "orbit", label: "Orbit", accent: "#b08a3e" },
];

/** @deprecated `prompt` (Round 10–11): the element was created for
 * MeyPrompt's OpenCode replica, then deprecated by owner direction —
 * MeyPrompt now binds `shadow`. Its geometry files stay in-tree
 * (`emblems/prompt.ts`, terminal pack history) for future use, but it
 * is deliberately unregistered: no union member, no emblem spec, no
 * glyph, no gateway seat, no builtin theme. Do not add new bindings. */

export function elementMeta(id: MeyCoreElement): MeyElementMeta {
  const found = ELEMENTS.find((e) => e.id === id);
  if (!found) throw new Error(`Unknown MeyElement: ${String(id)}`);
  return found;
}

export function isMeyCoreElement(value: unknown): value is MeyCoreElement {
  return ELEMENTS.some((e) => e.id === value);
}

export function isMeyElement(value: unknown): value is MeyElement {
  return isMeyCoreElement(value) || (MEY_WORDMARK_ONLY_ELEMENTS as readonly unknown[]).includes(value);
}
