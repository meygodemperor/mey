import { create } from "zustand";

export type Tool =
  | "select"
  | "rectangle"
  | "ellipse"
  | "line"
  | "text"
  | "image"
  | "hand"
  | "zoom"
  | "eyedropper";

interface ToolState {
  activeTool: Tool;
  previousTool: Tool;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  cornerRadius: number;
  fontSize: number;
  fontFamily: string;
  gridSize: number;
  snapEnabled: boolean;
  gridVisible: boolean;
  isDrawing: boolean;
  setActiveTool: (tool: Tool) => void;
  setFillColor: (color: string) => void;
  setStrokeColor: (color: string) => void;
  setStrokeWidth: (w: number) => void;
  setFontSize: (s: number) => void;
  setFontFamily: (f: string) => void;
  setGridSize: (s: number) => void;
  toggleSnap: () => void;
  toggleGrid: () => void;
  setIsDrawing: (d: boolean) => void;
  swapColors: () => void;
}

export const useToolStore = create<ToolState>()((set) => ({
  activeTool: "select",
  previousTool: "select",
  fillColor: "#3b82f6",
  strokeColor: "#1e293b",
  strokeWidth: 2,
  cornerRadius: 0,
  fontSize: 24,
  fontFamily: "Cabin",
  gridSize: 10,
  snapEnabled: true,
  gridVisible: false,
  isDrawing: false,

  setActiveTool: (tool) =>
    set((s) => ({ activeTool: tool, previousTool: s.activeTool })),

  setFillColor: (color) => set({ fillColor: color }),
  setStrokeColor: (color) => set({ strokeColor: color }),
  setStrokeWidth: (w) => set({ strokeWidth: w }),
  setFontSize: (s) => set({ fontSize: s }),
  setFontFamily: (f) => set({ fontFamily: f }),
  setGridSize: (s) => set({ gridSize: s }),
  toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),
  toggleGrid: () => set((s) => ({ gridVisible: !s.gridVisible })),
  setIsDrawing: (d) => set({ isDrawing: d }),
  swapColors: () =>
    set((s) => ({ fillColor: s.strokeColor, strokeColor: s.fillColor })),
}));
