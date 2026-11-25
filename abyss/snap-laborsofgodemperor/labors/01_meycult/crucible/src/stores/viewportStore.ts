import { create } from "zustand";

interface ViewportState {
  scale: number;
  x: number;
  y: number;
  setScale: (scale: number) => void;
  setPosition: (x: number, y: number) => void;
  reset: (width: number, height: number) => void;
}

export const useViewportStore = create<ViewportState>()((set) => ({
  scale: 1,
  x: 0,
  y: 0,
  setScale: (scale) => set({ scale: Math.max(0.1, Math.min(10, scale)) }),
  setPosition: (x, y) => set({ x, y }),
  reset: (width, height) =>
    set((s) => {
      const fitX = (width - 750) / 2;
      const fitY = (height - 1050) / 2;
      return { scale: 0.5, x: fitX, y: fitY };
    }),
}));
