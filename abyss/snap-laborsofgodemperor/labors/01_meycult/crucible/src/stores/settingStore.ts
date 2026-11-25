import { create } from "zustand";
import { persist } from "zustand/middleware";

interface GlobalParams {
  fateToUsd: number;
  minWager: number;
  maxWager: number;
  questTimerHours: number;
  conclaveVoteDurationHours: number;
  sacrificeTaxPercent: number;
  maxBoonsPerHero: number;
  maxBanesPerHero: number;
}

interface ApiConnection {
  id: string;
  name: string;
  url: string;
  key: string;
  enabled: boolean;
}

interface User {
  id: string;
  email: string;
  role: "admin" | "editor" | "viewer";
  lastActive: string;
}

interface SettingStore {
  globalParams: GlobalParams;
  apiConnections: ApiConnection[];
  users: User[];
  themePreset: string;
  setGlobalParams: (params: Partial<GlobalParams>) => void;
  addApiConnection: (conn: ApiConnection) => void;
  removeApiConnection: (id: string) => void;
  setUsers: (users: User[]) => void;
  setThemePreset: (preset: string) => void;
}

export const useSettingStore = create<SettingStore>()(
  persist(
    (set) => ({
      globalParams: {
        fateToUsd: 1,
        minWager: 1,
        maxWager: 1000,
        questTimerHours: 72,
        conclaveVoteDurationHours: 24,
        sacrificeTaxPercent: 15,
        maxBoonsPerHero: 3,
        maxBanesPerHero: 3,
      },
      apiConnections: [],
      users: [],
      themePreset: "crucible-dark",
      setGlobalParams: (params) =>
        set((s) => ({
          globalParams: { ...s.globalParams, ...params },
        })),
      addApiConnection: (conn) =>
        set((s) => ({
          apiConnections: [...s.apiConnections, conn],
        })),
      removeApiConnection: (id) =>
        set((s) => ({
          apiConnections: s.apiConnections.filter((c) => c.id !== id),
        })),
      setUsers: (users) => set({ users }),
      setThemePreset: (preset) => set({ themePreset: preset }),
    }),
    { name: "crucible-settings" },
  ),
);
