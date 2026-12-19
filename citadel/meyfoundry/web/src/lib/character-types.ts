/** Client-safe character shapes — the ONE format the selector UI and the
 * agentic designer both read/write. Plain interfaces, no server imports.
 *
 * Phase E v2 (supersedes the v1 slots map): ordered garments
 * (underlayer→suit→armour→belt→cape→props), face entries (hair /
 * beard / brows / marks), global palette overrides. Migration +
 * validation live in `src/foundry/validate.ts`; v1 records migrate
 * on load at every boundary (API, hero-db, store, render route). */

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

/** Recipe wear-slot taxonomy (pieces.ts PieceDef.slot). v2 garments
 * are ordered by layer; the slot says where a recipe is worn. */
export type Slot =
  | "suit"
  | "cape"
  | "mask"
  | "beard"
  | "headMark"
  | "belt"
  | "gloves"
  | "boots"
  | "emblem"
  | "prop"
  | "propLeft";

/** Garment layer order (underlayer → props). */
export type GarmentLayer =
  | "underlayer"
  | "suit"
  | "armour"
  | "belt"
  | "cape"
  | "props";

export const GARMENT_LAYERS: GarmentLayer[] = [
  "underlayer",
  "suit",
  "armour",
  "belt",
  "cape",
  "props",
];

/** Pose: named preset, target-based solver (Phase D), or the
 * deprecated Euler escape hatch (`bones`, retained only so legacy
 * regression fixtures like posetest2 render pixel-identical; new
 * authoring uses targets/grips — see foundry/pose/targets.ts). */
export interface PoseState {
  preset?: string;
  /** @deprecated escape hatch for legacy fixtures only */
  bones?: Record<string, [number, number, number]>;
  /** Phase D target-based pose (plan-relative anchors). When present,
   * the CCDIK target solver runs instead of the Euler FK path. */
  targets?: {
    rightWrist?: { anchor: string; offset: [number, number, number] };
    leftWrist?: { anchor: string; offset: [number, number, number] };
    rightAnkle?: { anchor: string; offset: [number, number, number]; yawDeg?: number };
    leftAnkle?: { anchor: string; offset: [number, number, number]; yawDeg?: number };
    head?: { yawDeg?: number; pitchDeg?: number };
    spine?: { pitchDeg?: number; twistDeg?: number };
  };
  /** Phase D grips: finger wrap around the held prop per hand. */
  grips?: {
    right?: { type: "wrap"; radius?: number; curl?: number; bladeDirWorld?: [number, number, number] };
    left?: { type: "wrap"; radius?: number; curl?: number; bladeDirWorld?: [number, number, number] };
  };
}

export interface Colorway {
  primary: string;
  secondary: string;
  accent: string;
}

/** One worn piece in v2: recipe id + param overrides + palette. */
export interface GarmentState {
  recipeId: string;
  params?: Record<string, number | string>;
  palette?: Colorway;
}

/** Face entries (Phase E): hair/beard/brows singletons, marks[]
 * stacking decals (forehead sigil etc.). Same entry shape. */
export interface FaceState {
  hair?: GarmentState;
  beard?: GarmentState;
  brows?: GarmentState;
  marks: GarmentState[];
}

export interface CharacterState {
  version: 2;
  baseId: BaseId;
  name: string;
  seed: number;
  pose?: PoseState;
  /** ordered underlayer→suit→armour→belt→cape→props */
  garments: GarmentState[];
  face: FaceState;
  /** global palette overrides, under each garment's own palette */
  palette?: Partial<Colorway>;
}

export const DEFAULT_CHARACTER: CharacterState = {
  version: 2,
  baseId: "superhero-male",
  garments: [],
  face: { marks: [] },
  seed: 66,
  name: "Untitled hero",
};
