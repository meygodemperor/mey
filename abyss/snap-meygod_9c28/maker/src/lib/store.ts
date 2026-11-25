/** Maker editor store — zustand + immer + zundo.
 * `doc` is the saveable project (history-tracked); `selectedId`/`dragging`
 * are UI-only (never saved, never undone). */
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { temporal } from "zundo";
import { RAIN_CHARSET } from "@meygod/core/glyphs";
import {
  MAKER_PRESETS,
  createDoc,
  type MakerDoc,
  type MakerLayer,
} from "./project";

interface MakerUi {
  selectedId: string | null;
  dragging: boolean;
}

interface MakerState {
  doc: MakerDoc;
  ui: MakerUi;
  setPreset: (preset: string) => void;
  setTitle: (title: string) => void;
  addLayer: (kind: MakerLayer["kind"]) => void;
  patchLayer: (id: string, patch: Partial<MakerLayer>) => void;
  moveLayer: (id: string, x: number, y: number) => void;
  removeLayer: (id: string) => void;
  toggleVisible: (id: string) => void;
  toggleLocked: (id: string) => void;
  select: (id: string | null) => void;
  setDragging: (dragging: boolean) => void;
  loadDoc: (doc: MakerDoc) => void;
}

let layerSeq = 0;
function layerId(kind: string): string {
  layerSeq += 1;
  return `${kind}-${Date.now().toString(36)}-${layerSeq}`;
}

function defaultLayer(kind: MakerLayer["kind"]): MakerLayer {
  const base = {
    id: layerId(kind),
    name: kind,
    visible: true,
    locked: false,
    opacity: 1,
    position: { x: 0, y: 0 },
    scale: 1,
    rotation: 0,
  };
  switch (kind) {
    case "rain":
      return {
        ...base,
        kind: "rain",
        seed: 7,
        density: 0.2,
        speed: 1,
        glow: true,
      };
    case "sigil":
      return { ...base, kind: "sigil", variant: "snapshot", glow: true };
    case "sigil3d":
      return {
        ...base,
        kind: "sigil3d",
        position: { x: 200, y: 150 },
        size: 420,
        tilt: 24,
        spinSpeed: 0.45,
        zoom: 1,
        calm: false,
      };
    case "brandmark":
      return {
        ...base,
        kind: "brandmark",
        meySize: 96,
        godSize: 96,
        godDx: 8,
        meyColor: "#ffe2e2",
        godColor: "#ff0606",
        glow: true,
      };
    case "text":
      return {
        ...base,
        kind: "text",
        text: "ARISE MeyHero",
        font: "heading",
        size: 72,
        color: "#ffe2e2",
      };
    case "image":
      return { ...base, kind: "image", assetId: "", fit: "cover" };
    case "quote":
      return {
        ...base,
        kind: "quote",
        quoteId: "1-1-16-white-void",
        showAttribution: true,
        size: 28,
      };
  }
}

export const RAIN_DEFAULT_CHARSET = RAIN_CHARSET;

export const useMaker = create<MakerState>()(
  temporal(
    immer((set) => ({
      doc: createDoc("wallpaper-fhd", "Untitled Brand rite"),
      ui: { selectedId: null, dragging: false },
      setPreset: (preset) =>
        set((s) => {
          const canvas = MAKER_PRESETS[preset];
          if (!canvas) return;
          s.doc.preset = preset;
          s.doc.canvas = { ...canvas };
          s.doc.updatedAt = new Date().toISOString();
        }),
      setTitle: (title) =>
        set((s) => {
          s.doc.title = title;
          s.doc.updatedAt = new Date().toISOString();
        }),
      addLayer: (kind) =>
        set((s) => {
          s.doc.layers.push(defaultLayer(kind));
          s.doc.updatedAt = new Date().toISOString();
        }),
      patchLayer: (id, patch) =>
        set((s) => {
          const l = s.doc.layers.find((x) => x.id === id);
          if (!l || l.locked) return;
          Object.assign(l, patch);
          s.doc.updatedAt = new Date().toISOString();
        }),
      moveLayer: (id, x, y) =>
        set((s) => {
          const l = s.doc.layers.find((x2) => x2.id === id);
          if (!l || l.locked) return;
          l.position = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
        }),
      removeLayer: (id) =>
        set((s) => {
          s.doc.layers = s.doc.layers.filter((x) => x.id !== id);
          if (s.ui.selectedId === id) s.ui.selectedId = null;
          s.doc.updatedAt = new Date().toISOString();
        }),
      toggleVisible: (id) =>
        set((s) => {
          const l = s.doc.layers.find((x) => x.id === id);
          if (l) l.visible = !l.visible;
        }),
      toggleLocked: (id) =>
        set((s) => {
          const l = s.doc.layers.find((x) => x.id === id);
          if (l) l.locked = !l.locked;
        }),
      select: (id) =>
        set((s) => {
          s.ui.selectedId = id;
        }),
      setDragging: (dragging) =>
        set((s) => {
          s.ui.dragging = dragging;
        }),
      loadDoc: (doc) =>
        set((s) => {
          s.doc = doc;
          s.ui.selectedId = null;
        }),
    })),
    {
      // History tracks the document only — selection/drag never undo.
      partialize: (s) => ({ doc: s.doc }) as unknown as MakerState,
      limit: 80,
    }
  )
);

export const undoMaker = () => useMaker.temporal.getState().undo();
export const redoMaker = () => useMaker.temporal.getState().redo();
