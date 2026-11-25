import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CrucibleState {
  sidebarOpen: boolean;
  currentPage: string;
  toggleSidebar: () => void;
  setCurrentPage: (page: string) => void;
}

export const useCrucibleStore = create<CrucibleState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      currentPage: "/items",
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setCurrentPage: (page) => set({ currentPage: page }),
    }),
    { name: "crucible-ui" },
  ),
);
