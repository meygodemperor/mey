import { create } from "zustand";
import {
  DEFAULT_CHARACTER,
  type BaseId,
  type CharacterState,
  type Colorway,
  type Slot,
} from "./character-types";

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
    set((s) => ({ character: { ...s.character, baseId } })),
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
  // Phase 3 replaces this v0 shuffle with palette-aware randomisation
  // over the piece library; the seeded contract stays.
  randomize: () =>
    set((s) => {
      const seed = s.character.seed + 1;
      const baseId: BaseId =
        s.character.baseId === "superhero-male"
          ? "superhero-female"
          : "superhero-male";
      return { character: { ...s.character, seed, baseId } };
    }),
  reset: () => set({ character: DEFAULT_CHARACTER }),
  load: (character) => set({ character }),
}));
