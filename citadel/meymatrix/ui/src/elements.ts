/** The twelve Mey elements — the identity axis of @meymatrix/ui.
 *
 * An element is the canonical answer to "which eye": every MeyEye and
 * MeyEmblem resolves its geometry from exactly one of these. Accents are
 * hand-authored in this table (surveyed from the source artwork); the
 * geometry codegen reads paths only, never colors.
 */
/** The core twelve — the elements with full geometry (emblem, glyph,
 * gateway seat) and a theme. */
export type MeyCoreElement =
  | "fire"
  | "earth"
  | "water"
  | "air"
  | "sun"
  | "abyss"
  | "sky"
  | "shadow"
  | "cross"
  | "lightning"
  | "tree"
  | "wheel";

/** Title-only elements — real elements (their own title) that carry NO
 * geometry or theme of their own. `way` = MeyGateway. */
export const MEY_TITLE_ONLY_ELEMENTS = ["way"] as const;
export type MeyTitleOnlyElement = (typeof MEY_TITLE_ONLY_ELEMENTS)[number];

/** Every element — the core twelve plus the title-only ones. */
export type MeyElement = MeyCoreElement | MeyTitleOnlyElement;

export interface MeyElementMeta {
  id: MeyCoreElement;
  label: string;
  /** Default accent for the element's emblem surround. */
  accent: string;
}

export const ELEMENTS: MeyElementMeta[] = [
  { id: "fire", label: "Fire", accent: "#FFE600" },
  { id: "earth", label: "Earth", accent: "#cc00ff" },
  { id: "water", label: "Water", accent: "#0066ff" },
  { id: "air", label: "Air", accent: "#22e06a" },
  { id: "sun", label: "Sun", accent: "#ff0606" },
  { id: "abyss", label: "Abyss", accent: "#ff0066" },
  { id: "sky", label: "Sky", accent: "#44ffff" },
  { id: "shadow", label: "Shadow", accent: "#ff6600" },
  { id: "cross", label: "Cross", accent: "#00a86b" },
  { id: "lightning", label: "Lightning", accent: "#f9c440" },
  { id: "tree", label: "Tree", accent: "#c08400" },
  { id: "wheel", label: "Wheel", accent: "#6c004b" },
];

export function elementMeta(id: MeyCoreElement): MeyElementMeta {
  const found = ELEMENTS.find((e) => e.id === id);
  if (!found) throw new Error(`Unknown MeyElement: ${String(id)}`);
  return found;
}

export function isMeyCoreElement(value: unknown): value is MeyCoreElement {
  return ELEMENTS.some((e) => e.id === value);
}

export function isMeyElement(value: unknown): value is MeyElement {
  return isMeyCoreElement(value) || (MEY_TITLE_ONLY_ELEMENTS as readonly unknown[]).includes(value);
}
