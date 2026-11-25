import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CultHierarchyTier {
  tier: number;
  title: string;
  requiredWins: number;
  requiredWagered: number;
  requiredTokenStake: number;
  votingPowerCap: number;
}

export interface Cult {
  id: string;
  name: string;
  element: string;
  sigil: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  description: string;
  philosophy: string;
  originStory: string;
  banner: string;
  passiveName: string;
  passiveDescription: string;
  passiveMechanic: string;
  passiveValue: number;
  activeName: string;
  activeDescription: string;
  activeMechanic: string;
  activeValue: number;
  activeCooldownDays: number;
  hierarchy: CultHierarchyTier[];
  exclusiveItemIds: string[];
  gamePreferences: Record<string, string>;
  createdAt: string;
}

interface CultStore {
  cults: Cult[];
  selectedCult: Cult | null;
  loading: boolean;
  setCults: (cults: Cult[]) => void;
  addCult: (cult: Cult) => void;
  updateCult: (id: string, data: Partial<Cult>) => void;
  deleteCult: (id: string) => void;
  selectCult: (cult: Cult | null) => void;
  setHierarchy: (id: string, hierarchy: CultHierarchyTier[]) => void;
  setLoading: (loading: boolean) => void;
}

export const useCultStore = create<CultStore>()(
  persist(
    (set) => ({
      cults: [],
      selectedCult: null,
      loading: false,
      setCults: (cults) => set({ cults }),
      addCult: (cult) => set((s) => ({ cults: [...s.cults, cult] })),
      updateCult: (id, data) =>
        set((s) => ({
          cults: s.cults.map((c) => (c.id === id ? { ...c, ...data } : c)),
          selectedCult:
            s.selectedCult?.id === id
              ? { ...s.selectedCult, ...data }
              : s.selectedCult,
        })),
      deleteCult: (id) =>
        set((s) => ({
          cults: s.cults.filter((c) => c.id !== id),
        })),
      selectCult: (cult) => set({ selectedCult: cult }),
      setHierarchy: (id, hierarchy) =>
        set((s) => ({
          cults: s.cults.map((c) =>
            c.id === id ? { ...c, hierarchy } : c,
          ),
        })),
      setLoading: (loading) => set({ loading }),
    }),
    { name: "crucible-cults" },
  ),
);
