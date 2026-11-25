import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Spell {
  id: string;
  name: string;
  description: string;
  arcanaType: "major" | "minor";
  suit: "mirrors" | "pearls" | "hammers" | "sparks" | null;
  virtue: string;
  tier: number;
  cardType: "power" | "support" | "sustained";
  cost: number;
  effect: Record<string, unknown>;
  prerequisites: string[];
  image: string;
  createdAt: string;
}

interface SpellStore {
  spells: Spell[];
  selectedSpell: Spell | null;
  loading: boolean;
  setSpells: (spells: Spell[]) => void;
  addSpell: (spell: Spell) => void;
  updateSpell: (id: string, data: Partial<Spell>) => void;
  deleteSpell: (id: string) => void;
  selectSpell: (spell: Spell | null) => void;
  setLoading: (loading: boolean) => void;
}

function gid() {
  return `spell_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useSpellStore = create<SpellStore>()(
  persist(
    (set) => ({
      spells: [],
      selectedSpell: null,
      loading: false,
      setSpells: (spells) => set({ spells }),
      addSpell: (spell) =>
        set((s) => ({ spells: [...s.spells, { ...spell, id: gid() }] })),
      updateSpell: (id, data) =>
        set((s) => ({
          spells: s.spells.map((sp) =>
            sp.id === id ? { ...sp, ...data } : sp,
          ),
        })),
      deleteSpell: (id) =>
        set((s) => ({
          spells: s.spells.filter((sp) => sp.id !== id),
        })),
      selectSpell: (spell) => set({ selectedSpell: spell }),
      setLoading: (loading) => set({ loading }),
    }),
    { name: "crucible-spells" },
  ),
);
