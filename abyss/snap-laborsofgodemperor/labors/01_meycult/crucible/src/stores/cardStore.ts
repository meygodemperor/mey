import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SavedCard {
  id: string;
  templateName: string;
  name: string;
  values: Record<string, string | number | undefined>;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
}

interface CardStore {
  cards: SavedCard[];
  addCard: (card: Omit<SavedCard, "id" | "createdAt" | "updatedAt">) => void;
  updateCard: (id: string, data: Partial<SavedCard>) => void;
  deleteCard: (id: string) => void;
  getCard: (id: string) => SavedCard | undefined;
  getCardsByTemplate: (templateName: string) => SavedCard[];
}

function generateId(): string {
  return `card_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useCardStore = create<CardStore>()(
  persist(
    (set, get) => ({
      cards: [],
      addCard: (card) =>
        set((s) => ({
          cards: [
            ...s.cards,
            {
              ...card,
              id: generateId(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
        })),
      updateCard: (id, data) =>
        set((s) => ({
          cards: s.cards.map((c) =>
            c.id === id
              ? { ...c, ...data, updatedAt: new Date().toISOString() }
              : c,
          ),
        })),
      deleteCard: (id) =>
        set((s) => ({
          cards: s.cards.filter((c) => c.id !== id),
        })),
      getCard: (id) => get().cards.find((c) => c.id === id),
      getCardsByTemplate: (templateName) =>
        get().cards.filter((c) => c.templateName === templateName),
    }),
    { name: "crucible-cards" },
  ),
);
