import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Item {
  id: string;
  name: string;
  description: string;
  flavor: string;
  baseType: string;
  source: string;
  tier: number;
  ilvl: number;
  image: string;
  virtues: Record<string, number>;
  effects: Effect[];
  prefixMods: string[];
  suffixMods: string[];
  stackable: boolean;
  stackLimit: number;
  stackGroup: string;
  onChainTokenId: string;
  priceFate: number;
  createdAt: string;
  updatedAt: string;
}

export interface Effect {
  trigger: string;
  action: string;
  target: string;
  value: number;
  condition?: string;
}

interface ItemFilters {
  search: string;
  tier: number | null;
  baseType: string | null;
  source: string | null;
}

interface ItemStore {
  items: Item[];
  selectedItem: Item | null;
  filters: ItemFilters;
  loading: boolean;
  setItems: (items: Item[]) => void;
  addItem: (item: Item) => void;
  updateItem: (id: string, data: Partial<Item>) => void;
  deleteItem: (id: string) => void;
  selectItem: (item: Item | null) => void;
  setFilters: (filters: Partial<ItemFilters>) => void;
  setLoading: (loading: boolean) => void;
}

function generateId() {
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useItemStore = create<ItemStore>()(
  persist(
    (set) => ({
      items: [],
      selectedItem: null,
      filters: { search: "", tier: null, baseType: null, source: null },
      loading: false,
      setItems: (items) => set({ items }),
      addItem: (item) =>
        set((s) => ({ items: [...s.items, { ...item, id: generateId() }] })),
      updateItem: (id, data) =>
        set((s) => ({
          items: s.items.map((i) => (i.id === id ? { ...i, ...data } : i)),
          selectedItem:
            s.selectedItem?.id === id
              ? { ...s.selectedItem, ...data }
              : s.selectedItem,
        })),
      deleteItem: (id) =>
        set((s) => ({
          items: s.items.filter((i) => i.id !== id),
          selectedItem: s.selectedItem?.id === id ? null : s.selectedItem,
        })),
      selectItem: (item) => set({ selectedItem: item }),
      setFilters: (filters) =>
        set((s) => ({ filters: { ...s.filters, ...filters } })),
      setLoading: (loading) => set({ loading }),
    }),
    { name: "crucible-items" },
  ),
);
