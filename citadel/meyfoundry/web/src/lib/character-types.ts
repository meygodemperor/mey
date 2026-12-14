/** Client-safe character shapes — the ONE format the selector UI and the
 * agentic designer both read/write. Plain interfaces, no server imports. */

export type BaseId = "superhero-male" | "superhero-female";

export interface BaseDef {
  label: string;
  url: string;
}

export const BASES: Record<BaseId, BaseDef> = {
  "superhero-male": {
    label: "Superhero · Male",
    url: "/models/base/superhero-male.glb",
  },
  "superhero-female": {
    label: "Superhero · Female",
    url: "/models/base/superhero-female.glb",
  },
};

/** Character ids the deterministic render route accepts. */
export function baseIdForCharacter(character: string | null): BaseId {
  switch (character) {
    case "superhero-female":
    case "stock-heroine":
      return "superhero-female";
    default:
      return "superhero-male";
  }
}

export type Slot =
  | "suit"
  | "cape"
  | "mask"
  | "belt"
  | "gloves"
  | "boots"
  | "emblem";

export const SLOTS: Slot[] = [
  "suit",
  "cape",
  "mask",
  "belt",
  "gloves",
  "boots",
  "emblem",
];

export interface Colorway {
  primary: string;
  secondary: string;
  accent: string;
}

export interface PieceState {
  pieceId: string;
  colors: Colorway;
}

export interface CharacterState {
  baseId: BaseId;
  slots: Partial<Record<Slot, PieceState>>;
  seed: number;
  name: string;
}

export const DEFAULT_CHARACTER: CharacterState = {
  baseId: "superhero-male",
  slots: {},
  seed: 66,
  name: "Untitled hero",
};
