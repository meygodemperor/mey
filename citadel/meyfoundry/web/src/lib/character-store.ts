import { create } from "zustand";
import {
  DEFAULT_CHARACTER,
  SLOTS,
  type BaseId,
  type CharacterState,
  type Colorway,
  type Slot,
} from "./character-types";
import {
  COLORWAYS,
  DEFAULT_COLORWAY,
  genderOfBase,
  pieceById,
  piecesForSlot,
} from "./pieces";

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

interface CharacterStore {
  character: CharacterState;
  setBase: (baseId: BaseId) => void;
  setSlot: (slot: Slot, piece: CharacterState["slots"][Slot]) => void;
  clearSlot: (slot: Slot) => void;
  setColors: (slot: Slot, colors: Colorway) => void;
  randomize: () => void;
  reset: () => void;
  load: (character: CharacterState) => void;
}

export const useCharacterStore = create<CharacterStore>((set) => ({
  character: DEFAULT_CHARACTER,
  setBase: (baseId) =>
    set((s) => {
      // Drop gender-locked pieces that no longer fit the new base.
      const gender = genderOfBase(baseId);
      const slots: CharacterState["slots"] = {};
      for (const [slot, piece] of Object.entries(s.character.slots)) {
        if (!piece) continue;
        const def = pieceById(piece.pieceId);
        if (def && (def.gender === "any" || def.gender === gender)) {
          slots[slot as Slot] = piece;
        }
      }
      return { character: { ...s.character, baseId, slots } };
    }),
  setSlot: (slot, piece) =>
    set((s) => ({
      character: {
        ...s.character,
        slots: { ...s.character.slots, [slot]: piece },
      },
    })),
  clearSlot: (slot) =>
    set((s) => {
      const slots = { ...s.character.slots };
      delete slots[slot];
      return { character: { ...s.character, slots } };
    }),
  setColors: (slot, colors) =>
    set((s) => {
      const current = s.character.slots[slot];
      if (!current) return s;
      return {
        character: {
          ...s.character,
          slots: { ...s.character.slots, [slot]: { ...current, colors } },
        },
      };
    }),
  randomize: () =>
    set((s) => {
      const seed = s.character.seed + 1;
      const rand = mulberry32(seed * 2654435761);
      const baseId: BaseId =
        rand() < 0.5 ? "superhero-male" : "superhero-female";
      const slots: CharacterState["slots"] = {};
      for (const slot of SLOTS) {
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
      return { character: { ...s.character, seed, baseId, slots } };
    }),
  reset: () => set({ character: DEFAULT_CHARACTER }),
  load: (character) => set({ character }),
}));
