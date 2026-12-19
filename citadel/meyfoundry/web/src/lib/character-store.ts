import { create } from "zustand";
import {
  DEFAULT_CHARACTER,
  type BaseId,
  type CharacterState,
  type Colorway,
  type GarmentState,
  type PoseState,
} from "./character-types";
import {
  COLORWAYS,
  DEFAULT_COLORWAY,
  genderOfBase,
  pieceById,
  piecesForSlot,
  type Gender,
} from "./pieces";
import {
  SLOT_ORDER,
  layerForSlot,
  loadCharacterState,
  migrateV1ToV2,
} from "@/foundry/validate";
import type { Slot } from "./character-types";

/** Deterministic PRNG (mulberry32) — same seed, same hero. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Randomize slot order (v1 iteration order, then migrated to v2). */
const RANDOMIZE_SLOTS: Slot[] = [
  "suit",
  "cape",
  "mask",
  "beard",
  "headMark",
  "belt",
  "gloves",
  "boots",
  "emblem",
  "prop",
  "propLeft",
];

export type EntryTarget =
  | { kind: "garment"; index: number }
  | { kind: "face"; field: "hair" | "beard" | "brows" }
  | { kind: "mark"; index: number };

function wearKey(recipeId: string): string {
  const def = pieceById(recipeId);
  // one garment per wear-slot (prop vs propLeft stay distinct)
  return def ? `slot:${def.slot}` : `recipe:${recipeId}`;
}

function garmentOrder(entry: GarmentState): number {
  const def = pieceById(entry.recipeId);
  if (!def) return 99;
  const layer = layerForSlot(def.slot, def);
  const layerRank = ["underlayer", "suit", "armour", "belt", "cape", "props"].indexOf(layer);
  return layerRank * 10 + SLOT_ORDER.indexOf(def.slot);
}

function sortGarments(garments: GarmentState[]): GarmentState[] {
  return garments
    .map((g, i) => ({ g, i }))
    .sort((a, b) => garmentOrder(a.g) - garmentOrder(b.g) || a.i - b.i)
    .map(({ g }) => g);
}

function fitsGender(recipeId: string, gender: Gender): boolean {
  const def = pieceById(recipeId);
  return !!def && (def.gender === "any" || def.gender === gender);
}

interface CharacterStore {
  character: CharacterState;
  setBase: (baseId: BaseId) => void;
  /** upsert a garment by wear-slot (null removes it) */
  setGarment: (entry: GarmentState | null, recipeId: string) => void;
  setFace: (field: "hair" | "beard" | "brows", entry: GarmentState | null) => void;
  addMark: (entry: GarmentState) => void;
  removeMark: (index: number) => void;
  setEntryColors: (target: EntryTarget, colors: Colorway) => void;
  setPose: (pose: PoseState) => void;
  randomize: () => void;
  reset: () => void;
  /** load any record shape (v1 migrates, v2 validates) */
  load: (character: unknown) => void;
}

export const useCharacterStore = create<CharacterStore>((set) => ({
  character: DEFAULT_CHARACTER,
  setBase: (baseId) =>
    set((s) => {
      // Drop gender-locked pieces that no longer fit the new base.
      const gender = genderOfBase(baseId);
      const garments = s.character.garments.filter((g) => fitsGender(g.recipeId, gender));
      const face = s.character.face;
      const keptFace = {
        marks: face.marks.filter((m) => fitsGender(m.recipeId, gender)),
        ...(face.hair && fitsGender(face.hair.recipeId, gender) ? { hair: face.hair } : {}),
        ...(face.beard && fitsGender(face.beard.recipeId, gender) ? { beard: face.beard } : {}),
        ...(face.brows && fitsGender(face.brows.recipeId, gender) ? { brows: face.brows } : {}),
      };
      return { character: { ...s.character, baseId, garments, face: keptFace } };
    }),
  setGarment: (entry, recipeId) =>
    set((s) => {
      const key = wearKey(recipeId);
      const rest = s.character.garments.filter((g) => wearKey(g.recipeId) !== key);
      const garments = entry ? sortGarments([...rest, entry]) : rest;
      return { character: { ...s.character, garments } };
    }),
  setFace: (field, entry) =>
    set((s) => {
      const face = { ...s.character.face };
      if (entry) face[field] = entry;
      else delete face[field];
      return { character: { ...s.character, face } };
    }),
  addMark: (entry) =>
    set((s) => ({
      character: {
        ...s.character,
        face: { ...s.character.face, marks: [...s.character.face.marks, entry] },
      },
    })),
  removeMark: (index) =>
    set((s) => ({
      character: {
        ...s.character,
        face: {
          ...s.character.face,
          marks: s.character.face.marks.filter((_, i) => i !== index),
        },
      },
    })),
  setEntryColors: (target, colors) =>
    set((s) => {
      const c = s.character;
      if (target.kind === "garment") {
        const garments = c.garments.map((g, i) =>
          i === target.index ? { ...g, palette: colors } : g,
        );
        return { character: { ...c, garments } };
      }
      if (target.kind === "mark") {
        const marks = c.face.marks.map((m, i) =>
          i === target.index ? { ...m, palette: colors } : m,
        );
        return { character: { ...c, face: { ...c.face, marks } } };
      }
      const current = c.face[target.field];
      if (!current) return s;
      return {
        character: {
          ...c,
          face: { ...c.face, [target.field]: { ...current, palette: colors } },
        },
      };
    }),
  setPose: (pose) =>
    set((s) => ({ character: { ...s.character, pose } })),
  randomize: () =>
    set((s) => {
      const seed = s.character.seed + 1;
      const rand = mulberry32(seed * 2654435761);
      const baseId: BaseId =
        rand() < 0.5 ? "superhero-male" : "superhero-female";
      const slots: Record<string, { pieceId: string; colors: Colorway }> = {};
      for (const slot of RANDOMIZE_SLOTS) {
        if (rand() < 0.25) continue; // leave some slots bare
        const options = piecesForSlot(slot, baseId);
        if (!options.length) continue;
        const def = options[Math.floor(rand() * options.length)];
        const preset = COLORWAYS[Math.floor(rand() * COLORWAYS.length)];
        slots[slot] = {
          pieceId: def.id,
          colors: preset?.colors ?? DEFAULT_COLORWAY,
        };
      }
      const migrated = migrateV1ToV2({
        baseId,
        name: s.character.name,
        seed,
        slots,
      });
      return { character: migrated };
    }),
  reset: () => set({ character: structuredClone(DEFAULT_CHARACTER) }),
  load: (character) =>
    set(() => {
      try {
        return { character: loadCharacterState(character) };
      } catch {
        return { character: structuredClone(DEFAULT_CHARACTER) };
      }
    }),
}));
