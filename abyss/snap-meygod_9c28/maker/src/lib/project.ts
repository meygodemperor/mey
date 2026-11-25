/** Maker project file — v1 schema (images + GIMP handoff, no video yet).
 * Single source of truth per asset. Human-readable, git-reviewable,
 * drivable by the MCP stdio bridge (file writes + REST preview later). */

export const MAKER_PROJECT_VERSION = 1 as const;

export type Vec2 = { x: number; y: number };

export interface MakerLayerBase {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  position: Vec2;
  scale: number;
  rotation: number;
}

export type MakerLayer =
  | (MakerLayerBase & {
      kind: "rain";
      seed: number;
      density: number;
      speed: number;
      glow: boolean;
    })
  | (MakerLayerBase & {
      kind: "sigil";
      variant: "vector" | "snapshot";
      glow: boolean;
    })
  | (MakerLayerBase & {
      kind: "sigil3d";
      size: number;
      tilt: number;
      spinSpeed: number;
      zoom: number;
      calm: boolean;
    })
  | (MakerLayerBase & {
      kind: "brandmark";
      meySize: number;
      godSize: number;
      godDx: number;
      meyColor: string;
      godColor: string;
      glow: boolean;
    })
  | (MakerLayerBase & {
      kind: "text";
      text: string;
      font: "brand" | "heading" | "body" | "mono";
      size: number;
      color: string;
    })
  | (MakerLayerBase & {
      kind: "image";
      assetId: string;
      fit: "cover" | "contain";
    })
  | (MakerLayerBase & {
      kind: "quote";
      quoteId: string;
      showAttribution: boolean;
      size: number;
    });

export interface MakerCanvas {
  w: number;
  h: number;
  bg: string | null;
}

export interface MakerDoc {
  version: typeof MAKER_PROJECT_VERSION;
  id: string;
  title: string;
  preset: string;
  canvas: MakerCanvas;
  layers: MakerLayer[];
  updatedAt: string;
}

/** Brand-pack presets — v1 template set (stream pack lands in v2). */
export const MAKER_PRESETS: Record<string, MakerCanvas> = {
  "logo-1024": { w: 1024, h: 1024, bg: null },
  "wallpaper-fhd": { w: 1920, h: 1080, bg: "#000000" },
  "wallpaper-4k": { w: 3840, h: 2160, bg: "#000000" },
  "phone": { w: 1290, h: 2796, bg: "#000000" },
  "banner-1200x480": { w: 1200, h: 480, bg: "#0d0303" },
  "avatar-800": { w: 800, h: 800, bg: null },
  "panel-320": { w: 320, h: 160, bg: "#1a0505" },
};

export function createDoc(preset: string, title: string): MakerDoc {
  const canvas = MAKER_PRESETS[preset] ?? MAKER_PRESETS["wallpaper-fhd"];
  return {
    version: MAKER_PROJECT_VERSION,
    id: `${preset}-${Date.now().toString(36)}`,
    title,
    preset,
    canvas,
    layers: [],
    updatedAt: new Date().toISOString(),
  };
}
