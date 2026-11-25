"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_MESH, type MeshPulseSettings } from "../components/MeshPulse";
import { DEFAULT_BLUEPRINT, type BlueprintSettings } from "../components/BlueprintGrid";

export const MEY_FONTS = {
  chakra: { label: "Chakra Petch", var: "var(--font-logo)" },
  fredoka: { label: "Fredoka", var: "var(--font-load-fredoka)" },
  baloo: { label: "Baloo 2", var: "var(--font-load-baloo)" },
} as const;
export type MeyFont = keyof typeof MEY_FONTS;

export const FOUNDRY_FONTS = {
  chakra: { label: "Chakra Petch", var: "var(--font-logo)" },
  fredoka: { label: "Fredoka", var: "var(--font-load-fredoka)" },
  baloo: { label: "Baloo 2", var: "var(--font-load-baloo)" },
  titan: { label: "Titan One", var: "var(--font-load-titan)" },
  shrikhand: { label: "Shrikhand", var: "var(--font-load-shrikhand)" },
  bungee: { label: "Bungee", var: "var(--font-load-bungee)" },
  righteous: { label: "Righteous", var: "var(--font-load-righteous)" },
} as const;
export type FoundryFont = keyof typeof FOUNDRY_FONTS;

export const HEADING_FONTS = {
  rajdhani: { label: "Rajdhani", var: "var(--font-heading)" },
  fredoka: { label: "Fredoka", var: "var(--font-load-fredoka)" },
  baloo: { label: "Baloo 2", var: "var(--font-load-baloo)" },
  titan: { label: "Titan One", var: "var(--font-load-titan)" },
} as const;
export type HeadingFont = keyof typeof HEADING_FONTS;

export const BODY_FONTS = {
  grotesk: { label: "Space Grotesk", var: "var(--font-body)" },
  fredoka: { label: "Fredoka", var: "var(--font-load-fredoka)" },
  baloo: { label: "Baloo 2", var: "var(--font-load-baloo)" },
} as const;
export type BodyFont = keyof typeof BODY_FONTS;

export const ACCENTS = [
  { name: "Royal", a: "#7c3aed", b: "#a855f7" },
  { name: "Neon", a: "#cc00ff", b: "#ff00cc" },
  { name: "Violet", a: "#582C83", b: "#c4b5fd" },
  { name: "Deep", a: "#2a1656", b: "#7c3aed" },
] as const;

export const LOGO_GLOWS = [
  { name: "Off", css: "none" },
  { name: "Soft", css: "drop-shadow(0 0 10px rgba(204,0,255,0.4))" },
  {
    name: "Strong",
    css: "drop-shadow(0 0 18px rgba(204,0,255,0.5)) drop-shadow(0 0 64px rgba(204,0,255,0.35))",
  },
  {
    name: "Blaze",
    css: "drop-shadow(0 0 24px rgba(204,0,255,0.65)) drop-shadow(0 0 90px rgba(204,0,255,0.45))",
  },
] as const;

export const VOID_TINTS = {
  void: { label: "Void", css: "#0a0a0f" },
  plum: { label: "Plum", css: "#120826" },
  black: { label: "Black", css: "#050309" },
} as const;
export type VoidTint = keyof typeof VOID_TINTS;

export interface FoundryThemeSettings {
  meyFont: MeyFont;
  foundryFont: FoundryFont;
  headingFont: HeadingFont;
  bodyFont: BodyFont;
  foundryScale: number;
  foundryOverlap: number;
  foundrySpacing: number;
  foundryColor: string;
  accent: number;
  logoGlow: number;
  voidTint: VoidTint;
  meshEnabled: boolean;
  mesh: MeshPulseSettings;
  bpEnabled: boolean;
  bp: BlueprintSettings;
  models3d: boolean;
}

export const DEFAULT_THEME: FoundryThemeSettings = {
  meyFont: "chakra",
  foundryFont: "chakra",
  headingFont: "rajdhani",
  bodyFont: "grotesk",
  foundryScale: 1,
  foundryOverlap: 0,
  foundrySpacing: 0,
  foundryColor: "#cc00ff",
  accent: 0,
  logoGlow: 1,
  voidTint: "void",
  meshEnabled: true,
  mesh: DEFAULT_MESH,
  bpEnabled: true,
  bp: DEFAULT_BLUEPRINT,
  models3d: true,
};

const STORAGE_KEY = "meyfoundry-theme";

function loadInitial(): FoundryThemeSettings {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME;
    const parsed = JSON.parse(raw) as Partial<FoundryThemeSettings>;
    return {
      ...DEFAULT_THEME,
      ...parsed,
      mesh: { ...DEFAULT_MESH, ...(parsed.mesh ?? {}) },
      bp: { ...DEFAULT_BLUEPRINT, ...(parsed.bp ?? {}) },
    };
  } catch {
    return DEFAULT_THEME;
  }
}

let state: FoundryThemeSettings = DEFAULT_THEME;
let hydrated = false;
const listeners = new Set<() => void>();

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function emit() {
  persist();
  listeners.forEach((l) => l());
}

function ensureHydrated() {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    state = loadInitial();
  }
}

export function getTheme(): FoundryThemeSettings {
  ensureHydrated();
  return state;
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setTheme(patch: Partial<FoundryThemeSettings>) {
  state = { ...state, ...patch };
  emit();
}

export function setMesh(patch: Partial<MeshPulseSettings>) {
  state = { ...state, mesh: { ...state.mesh, ...patch } };
  emit();
}

export function setBp(patch: Partial<BlueprintSettings>) {
  state = { ...state, bp: { ...state.bp, ...patch } };
  emit();
}

export function resetTheme() {
  state = {
    ...DEFAULT_THEME,
    mesh: { ...DEFAULT_MESH },
    bp: { ...DEFAULT_BLUEPRINT },
  };
  emit();
}

export function useFoundryTheme(): FoundryThemeSettings {
  return useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
}

export function themeSummary(s: FoundryThemeSettings): string {
  const a = ACCENTS[s.accent] ?? ACCENTS[0];
  return [
    `Mey font: ${MEY_FONTS[s.meyFont].label}`,
    `Foundry font: ${FOUNDRY_FONTS[s.foundryFont].label} (${s.foundryScale.toFixed(2)}x, overlap ${s.foundryOverlap.toFixed(2)}em, spacing ${s.foundrySpacing.toFixed(2)}em, color ${s.foundryColor})`,
    `Heading font: ${HEADING_FONTS[s.headingFont].label}`,
    `Body font: ${BODY_FONTS[s.bodyFont].label}`,
    `Accent: ${a.name} (${a.a} / ${a.b})`,
    `Logo glow: ${LOGO_GLOWS[s.logoGlow]?.name ?? "?"}`,
    `Void: ${VOID_TINTS[s.voidTint].label}`,
    `Mesh: ${s.meshEnabled ? "on" : "off"}`,
    `Blueprint: ${s.bpEnabled ? "on" : "off"}`,
    `3D models: ${s.models3d ? "on" : "off"}`,
  ].join("\n");
}
