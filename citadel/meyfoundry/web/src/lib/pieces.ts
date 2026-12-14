import type { BaseId, Colorway, Slot } from "./character-types";

export type Gender = "male" | "female";
export type PieceKind = "glb" | "glb-group" | "cape" | "belt" | "emblem";

export interface PieceDef {
  id: string;
  label: string;
  slot: Slot;
  gender: Gender | "any";
  kind: PieceKind;
  /** GLB files to wear (groups wear several, bound to the shared skeleton). */
  urls?: string[];
  /** Procedural builder params (cape/belt/emblem). */
  params?: Record<string, number | string>;
}

export function genderOfBase(baseId: BaseId): Gender {
  return baseId === "superhero-female" ? "female" : "male";
}

const P = "/models/pieces";

export const PIECES: PieceDef[] = [
  // ---- suits (full outfit groups, gender-matched) ----
  {
    id: "suit-ranger-male",
    label: "Ranger suit",
    slot: "suit",
    gender: "male",
    kind: "glb-group",
    urls: [
      `${P}/male_ranger_body.glb`,
      `${P}/male_ranger_arms.glb`,
      `${P}/male_ranger_legs.glb`,
      `${P}/male_ranger_feet_boots.glb`,
    ],
  },
  {
    id: "suit-ranger-female",
    label: "Ranger suit",
    slot: "suit",
    gender: "female",
    kind: "glb-group",
    urls: [
      `${P}/female_ranger_body.glb`,
      `${P}/female_ranger_arms.glb`,
      `${P}/female_ranger_legs.glb`,
      `${P}/female_ranger_feet.glb`,
    ],
  },
  {
    id: "suit-peasant-male",
    label: "Peasant garb",
    slot: "suit",
    gender: "male",
    kind: "glb-group",
    urls: [
      `${P}/male_peasant_body.glb`,
      `${P}/male_peasant_arms.glb`,
      `${P}/male_peasant_legs.glb`,
      `${P}/male_peasant_feet.glb`,
    ],
  },
  {
    id: "suit-peasant-female",
    label: "Peasant garb",
    slot: "suit",
    gender: "female",
    kind: "glb-group",
    urls: [
      `${P}/female_peasant_body.glb`,
      `${P}/female_peasant_arms.glb`,
      `${P}/female_peasant_legs.glb`,
      `${P}/female_peasant_feet.glb`,
    ],
  },
  // ---- cape (procedural) ----
  {
    id: "cape-classic",
    label: "Classic cape",
    slot: "cape",
    gender: "any",
    kind: "cape",
    params: { length: 1.05, topWidth: 0.42, bottomWidth: 0.62 },
  },
  {
    id: "cape-long",
    label: "Ceremonial cape",
    slot: "cape",
    gender: "any",
    kind: "cape",
    params: { length: 1.45, topWidth: 0.46, bottomWidth: 0.78 },
  },
  // ---- mask / hood ----
  {
    id: "mask-hood-male",
    label: "Ranger hood",
    slot: "mask",
    gender: "male",
    kind: "glb",
    urls: [`${P}/male_ranger_head_hood.glb`],
  },
  {
    id: "mask-hood-female",
    label: "Ranger hood",
    slot: "mask",
    gender: "female",
    kind: "glb",
    urls: [`${P}/female_ranger_head_hood.glb`],
  },
  // ---- belt (procedural) ----
  {
    id: "belt-classic",
    label: "Classic belt",
    slot: "belt",
    gender: "any",
    kind: "belt",
    params: { buckle: "rect", band: 0.07 },
  },
  {
    id: "belt-hex",
    label: "Hex-buckle belt",
    slot: "belt",
    gender: "any",
    kind: "belt",
    params: { buckle: "hex", band: 0.085 },
  },
  // ---- gloves (ranger arms worn as armoured sleeves) ----
  {
    id: "gloves-ranger-male",
    label: "Ranger arms",
    slot: "gloves",
    gender: "male",
    kind: "glb",
    urls: [`${P}/male_ranger_arms.glb`],
  },
  {
    id: "gloves-ranger-female",
    label: "Ranger arms",
    slot: "gloves",
    gender: "female",
    kind: "glb",
    urls: [`${P}/female_ranger_arms.glb`],
  },
  // ---- boots ----
  {
    id: "boots-ranger-male",
    label: "Ranger boots",
    slot: "boots",
    gender: "male",
    kind: "glb",
    urls: [`${P}/male_ranger_feet_boots.glb`],
  },
  {
    id: "boots-ranger-female",
    label: "Ranger boots",
    slot: "boots",
    gender: "female",
    kind: "glb",
    urls: [`${P}/female_ranger_feet.glb`],
  },
  // ---- emblem (procedural decal shapes) ----
  { id: "emblem-star", label: "Star", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "star" } },
  { id: "emblem-bolt", label: "Bolt", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "bolt" } },
  { id: "emblem-sun", label: "Sunburst", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "sun" } },
  { id: "emblem-diamond", label: "Diamond", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "diamond" } },
  { id: "emblem-eye", label: "Eye", slot: "emblem", gender: "any", kind: "emblem", params: { shape: "eye" } },
];

export function pieceById(id: string): PieceDef | undefined {
  return PIECES.find((p) => p.id === id);
}

export function piecesForSlot(slot: Slot, baseId: BaseId): PieceDef[] {
  const gender = genderOfBase(baseId);
  return PIECES.filter(
    (p) => p.slot === slot && (p.gender === "any" || p.gender === gender),
  );
}

export interface ColorwayPreset {
  name: string;
  colors: Colorway;
}

/** Tint presets. GLB pieces multiply their texture by `primary`;
 * procedural pieces use the colours directly. "Original" = unmodified. */
export const COLORWAYS: ColorwayPreset[] = [
  { name: "Original", colors: { primary: "#ffffff", secondary: "#c9a227", accent: "#ffffff" } },
  { name: "Crimson", colors: { primary: "#ff6a5e", secondary: "#ffd94d", accent: "#ffffff" } },
  { name: "Azure", colors: { primary: "#6aa8ff", secondary: "#d7e6ff", accent: "#ffffff" } },
  { name: "Violet", colors: { primary: "#c07aff", secondary: "#ffd94d", accent: "#ffffff" } },
  { name: "Gold", colors: { primary: "#ffc94d", secondary: "#7a3b00", accent: "#ffffff" } },
  { name: "Shadow", colors: { primary: "#8a8fa8", secondary: "#cc00ff", accent: "#ffffff" } },
  { name: "Forest", colors: { primary: "#7ed491", secondary: "#c9a227", accent: "#ffffff" } },
  { name: "Ember", colors: { primary: "#ff9a3d", secondary: "#3d2b1a", accent: "#ffffff" } },
];

export const DEFAULT_COLORWAY: Colorway = COLORWAYS[0].colors;
