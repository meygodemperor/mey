import type { MeyEyeBrand } from "../eye";
import type { MandalaSlotId } from "./mandala-geometry";

/** Every light the hero tends. `sun` is computed, never entered. */
export type ElementId = MandalaSlotId;

/** The four elemental lights the choice buttons drive. */
export type ChoiceElementId = "air" | "water" | "earth" | "fire";

/** Every card on the board — the six lights plus the enthroned sun. */
export type CardId = ElementId | "sun";

export type NoteId = CardId;

export interface ElementMeta {
  id: CardId;
  /** the trial's name — Meditation, Reading, Labor… */
  label: string;
  /** the attribute the trial feeds — its score wears this name. */
  attribute: string;
  brand: MeyEyeBrand;
  color: string;
  /** the four choice marks apply to these; sky is auto, abyss semi-auto,
   * sun is computed (no options). */
  mode: "choice" | "auto" | "override" | "computed";
}

/** The six lights, in mandala order (matches the abyss canon). */
export const ELEMENTS: ElementMeta[] = [
  { id: "air", label: "Meditation", attribute: "Lucidity", brand: "buddy", color: "#22e06a", mode: "choice" },
  { id: "water", label: "Reading", attribute: "Wisdom", brand: "hero", color: "#0066ff", mode: "choice" },
  { id: "earth", label: "Labor", attribute: "Fortitude", brand: "foundry", color: "#cc00ff", mode: "choice" },
  { id: "fire", label: "Exercise", attribute: "Overcoming", brand: "cult", color: "#FFE600", mode: "choice" },
  { id: "sky", label: "Transcend", attribute: "Transcendence", brand: "empire", color: "#44ffff", mode: "auto" },
  { id: "abyss", label: "Failure", attribute: "Rebirth", brand: "vanguard", color: "#ff0066", mode: "override" },
];

/** The sun at center — computed from the six lights, no options. */
export const SUN: ElementMeta = {
  id: "sun",
  label: "Hero",
  attribute: "Power",
  brand: "god",
  color: "#ff0606",
  mode: "computed",
};

/** Every board card, in board order — six lights, then the sun. */
export const CARDS: ElementMeta[] = [...ELEMENTS, SUN];

export function elementMeta(id: ElementId): ElementMeta {
  return ELEMENTS.find((e) => e.id === id) ?? ELEMENTS[0];
}

/** The four elemental lights the choice buttons drive. */
export const CHOICE_ELEMENTS: ChoiceElementId[] = ["air", "water", "earth", "fire"];
