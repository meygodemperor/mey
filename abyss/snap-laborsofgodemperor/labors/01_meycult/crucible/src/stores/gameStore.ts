import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Minigame {
  id: string;
  name: string;
  type: "pve" | "pvp" | "coop" | "competitive";
  minPlayers: number;
  maxPlayers: number;
  timeLimitSeconds: number;
  difficultyCurve: number[];
  entryCost: number;
  cooldownHours: number;
  status: string;
}

export interface LootTable {
  id: string;
  name: string;
  entries: LootTableEntry[];
}

export interface LootTableEntry {
  itemId: string;
  itemName: string;
  weight: number;
  guaranteed: boolean;
  condition?: string;
}

export interface Game {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  banner: string;
  status: string;
  minigames: Minigame[];
  lootTables: LootTable[];
  createdAt: string;
}

interface GameStore {
  games: Game[];
  selectedGame: Game | null;
  loading: boolean;
  setGames: (games: Game[]) => void;
  addGame: (game: Game) => void;
  updateGame: (slug: string, data: Partial<Game>) => void;
  deleteGame: (slug: string) => void;
  selectGame: (game: Game | null) => void;
  addMinigame: (slug: string, minigame: Minigame) => void;
  updateMinigame: (slug: string, mid: string, data: Partial<Minigame>) => void;
  deleteMinigame: (slug: string, mid: string) => void;
  addLootTable: (slug: string, table: LootTable) => void;
  setLoading: (loading: boolean) => void;
}

function gid() {
  return `game_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      games: [],
      selectedGame: null,
      loading: false,
      setGames: (games) => set({ games }),
      addGame: (game) =>
        set((s) => ({ games: [...s.games, { ...game, id: gid() }] })),
      updateGame: (slug, data) =>
        set((s) => ({
          games: s.games.map((g) =>
            g.slug === slug ? { ...g, ...data } : g,
          ),
        })),
      deleteGame: (slug) =>
        set((s) => ({
          games: s.games.filter((g) => g.slug !== slug),
        })),
      selectGame: (game) => set({ selectedGame: game }),
      addMinigame: (slug, minigame) =>
        set((s) => ({
          games: s.games.map((g) =>
            g.slug === slug
              ? { ...g, minigames: [...g.minigames, minigame] }
              : g,
          ),
        })),
      updateMinigame: (slug, mid, data) =>
        set((s) => ({
          games: s.games.map((g) =>
            g.slug === slug
              ? {
                  ...g,
                  minigames: g.minigames.map((m) =>
                    m.id === mid ? { ...m, ...data } : m,
                  ),
                }
              : g,
          ),
        })),
      deleteMinigame: (slug, mid) =>
        set((s) => ({
          games: s.games.map((g) =>
            g.slug === slug
              ? {
                  ...g,
                  minigames: g.minigames.filter((m) => m.id !== mid),
                }
              : g,
          ),
        })),
      addLootTable: (slug, table) =>
        set((s) => ({
          games: s.games.map((g) =>
            g.slug === slug
              ? { ...g, lootTables: [...g.lootTables, table] }
              : g,
          ),
        })),
      setLoading: (loading) => set({ loading }),
    }),
    { name: "crucible-games" },
  ),
);
