import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Relic {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: string;
  slotType: string;
  maxCharges: number;
  rechargeRate: number;
  conditions: ConditionOutcomePair[];
  stackable: boolean;
  stackLimit: number;
  stackGroup: string;
  onChainTokenId: string;
  createdAt: string;
}

export interface ConditionOutcomePair {
  trigger: string;
  outcome: string;
  value: number;
  cooldown: number;
  duration: string;
  stacking: string;
}

interface RelicStore {
  relics: Relic[];
  selectedRelic: Relic | null;
  loading: boolean;
  setRelics: (relics: Relic[]) => void;
  addRelic: (relic: Relic) => void;
  updateRelic: (id: string, data: Partial<Relic>) => void;
  deleteRelic: (id: string) => void;
  selectRelic: (relic: Relic | null) => void;
  setLoading: (loading: boolean) => void;
}

function gid() {
  return `relic_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useRelicStore = create<RelicStore>()(
  persist(
    (set) => ({
      relics: [],
      selectedRelic: null,
      loading: false,
      setRelics: (relics) => set({ relics }),
      addRelic: (relic) =>
        set((s) => ({ relics: [...s.relics, { ...relic, id: gid() }] })),
      updateRelic: (id, data) =>
        set((s) => ({
          relics: s.relics.map((r) => (r.id === id ? { ...r, ...data } : r)),
        })),
      deleteRelic: (id) =>
        set((s) => ({
          relics: s.relics.filter((r) => r.id !== id),
        })),
      selectRelic: (relic) => set({ selectedRelic: relic }),
      setLoading: (loading) => set({ loading }),
    }),
    { name: "crucible-relics" },
  ),
);
