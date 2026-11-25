"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BgEffect =
  | "wind" | "rays" | "embers" | "speedlines" | "clouds"
  | "letterpress" | "kirby" | "benday" | "burst" | "offregister" | "caption";

/** Display faces for the "GOD" half of the wordmark. Ruthless Wreckin is
 * the original GOD font — the default. */
export const HERO_FONTS = {
  ruthless: { label: "Ruthless Wreckin", var: "var(--font-load-ruthless)" },
  anton: { label: "Anton", var: "var(--font-load-anton)" },
  archivo: { label: "Archivo Black", var: "var(--font-load-archivo)" },
  alfa: { label: "Alfa Slab", var: "var(--font-load-alfa)" },
  bebas: { label: "Bebas Neue", var: "var(--font-load-bebas)" },
  bricolage: { label: "Bricolage", var: "var(--font-load-bricolage)" },
  unbounded: { label: "Unbounded", var: "var(--font-load-unbounded)" },
} as const;
export type HeroFont = keyof typeof HERO_FONTS;

/** Display faces for trial rank letters + center score (mandala grades,
 * history stamps). All vars are loaded in app/layout.tsx — no new fonts. */
export const RANK_FONTS = {
  ruthless: { label: "Ruthless Wreckin", var: "var(--font-load-ruthless)" },
  anton: { label: "Anton", var: "var(--font-load-anton)" },
  archivo: { label: "Archivo Black", var: "var(--font-load-archivo)" },
  alfa: { label: "Alfa Slab", var: "var(--font-load-alfa)" },
  bebas: { label: "Bebas Neue", var: "var(--font-load-bebas)" },
  blackops: { label: "Black Ops One", var: "var(--font-load-blackops)" },
  bungee: { label: "Bungee", var: "var(--font-load-bungee)" },
  bangers: { label: "Bangers", var: "var(--font-load-bangers)" },
  luckiest: { label: "Luckiest Guy", var: "var(--font-load-luckiest)" },
  russo: { label: "Russo One", var: "var(--font-load-russo)" },
  oswald: { label: "Oswald", var: "var(--font-load-oswald)" },
  orbitron: { label: "Orbitron", var: "var(--font-load-orbitron)" },
} as const;
export type RankFont = keyof typeof RANK_FONTS;

/** Heroic tech faces for the "Mey" half. */
export const MEY_FONTS = {
  chakra: { label: "Chakra Petch", var: "var(--font-load-chakra)" },
  orbitron: { label: "Orbitron", var: "var(--font-load-orbitron)" },
  audiowide: { label: "Audiowide", var: "var(--font-load-audiowide)" },
  michroma: { label: "Michroma", var: "var(--font-load-michroma)" },
} as const;
export type MeyFont = keyof typeof MEY_FONTS;

export const HEADING_FONTS = {
  cinzel: { label: "Cinzel", var: "var(--font-load-cinzel)" },
  unbounded: { label: "Unbounded", var: "var(--font-load-unbounded)" },
  bricolage: { label: "Bricolage", var: "var(--font-load-bricolage)" },
  anton: { label: "Anton", var: "var(--font-load-anton)" },
  bungee: { label: "Bungee", var: "var(--font-load-bungee)" },
  bangers: { label: "Bangers", var: "var(--font-load-bangers)" },
  oswald: { label: "Oswald", var: "var(--font-load-oswald)" },
  blackops: { label: "Black Ops One", var: "var(--font-load-blackops)" },
  luckiest: { label: "Luckiest Guy", var: "var(--font-load-luckiest)" },
  russo: { label: "Russo One", var: "var(--font-load-russo)" },
  playfair: { label: "Playfair", var: "var(--font-load-playfair)" },
  marcellus: { label: "Marcellus", var: "var(--font-load-marcellus)" },
} as const;
export type HeadingFont = keyof typeof HEADING_FONTS;

export const BODY_FONTS = {
  outfit: { label: "Outfit", var: "var(--font-load-outfit)" },
  exo2: { label: "Exo 2", var: "var(--font-load-exo2)" },
  rajdhani: { label: "Rajdhani", var: "var(--font-load-rajdhani)" },
  spacegrot: { label: "Space Grotesk", var: "var(--font-load-spacegrot)" },
  manrope: { label: "Manrope", var: "var(--font-load-manrope)" },
  barlowc: { label: "Barlow Condensed", var: "var(--font-load-barlowc)" },
  sairac: { label: "Saira Condensed", var: "var(--font-load-sairac)" },
  inter: { label: "Inter", var: "var(--font-load-inter)" },
  figtree: { label: "Figtree", var: "var(--font-load-figtree)" },
  worksans: { label: "Work Sans", var: "var(--font-load-worksans)" },
  sourcesans: { label: "Source Sans 3", var: "var(--font-load-sourcesans)" },
  publicsans: { label: "Public Sans", var: "var(--font-load-publicsans)" },
  nunitosans: { label: "Nunito Sans", var: "var(--font-load-nunitosans)" },
} as const;
export type BodyFont = keyof typeof BODY_FONTS;

export const LIGHT_TINTS = {
  porcelain: { label: "Porcelain", bg: "#faf8f6" },
  bone: { label: "Bone", bg: "#f5f1ec" },
  ash: { label: "Ash", bg: "#efeae6" },
} as const;
export type LightTint = keyof typeof LIGHT_TINTS;

export const LOGO_GLOWS = [
  { name: "Off", css: "none" },
  { name: "Soft", css: "drop-shadow(0 0 10px rgba(255,6,6,0.3))" },
  { name: "Strong", css: "drop-shadow(0 0 18px rgba(255,6,6,0.35)) drop-shadow(0 0 64px rgba(255,6,6,0.18))" },
  { name: "Blaze", css: "drop-shadow(0 0 26px rgba(255,6,6,0.5)) drop-shadow(0 0 96px rgba(255,6,6,0.3))" },
] as const;

export type ThemeSettings = {
  preset: string;
  accent: string;
  meyFont: MeyFont;
  heroFont: HeroFont;
  rankFont: RankFont;
  scoreFont: RankFont;
  headingFont: HeadingFont;
  bodyFont: BodyFont;
  heroScale: number;
  heroOverlap: number;
  heroSpacing: number;
  heroColor: string;
  lightTint: LightTint;
  effects: BgEffect[];
  density: number; // 0-100 particle density
  speed: number; // 0-2x motion speed
  opacity: number; // 0-1 effect opacity
  logoGlow: number; // index into LOGO_GLOWS
  grain: boolean;
  motion: "auto" | "full" | "calm" | "off";
  logoVariant: "full" | "mono-red" | "mono-black";
};

export const PRESETS: Record<string, Partial<ThemeSettings>> = {
  Bloodmoon: { accent: "#ff0606", lightTint: "porcelain", effects: ["rays", "speedlines", "embers", "wind", "clouds"] },
  Dawn: { accent: "#ff0606", lightTint: "porcelain", effects: ["rays", "clouds", "benday"] },
  Ember: { accent: "#c1121f", lightTint: "ash", effects: ["wind", "embers", "kirby", "speedlines"] },
  Rose: { accent: "#e63946", lightTint: "porcelain", effects: ["caption", "burst", "benday", "letterpress"] },
};

/** The locked MeyGOD default — Bloodmoon preset. Reset returns here. */
export const DEFAULT_THEME: ThemeSettings = {
  preset: "Bloodmoon",
  accent: "#ff0606",
  meyFont: "chakra",
  heroFont: "ruthless",
  rankFont: "bungee",
  scoreFont: "bangers",
  headingFont: "oswald",
  bodyFont: "figtree",
  heroScale: 1.25,
  heroOverlap: 0.29,
  heroSpacing: 0,
  heroColor: "",
  lightTint: "porcelain",
  effects: ["rays", "speedlines", "embers", "clouds", "caption", "wind"],
  density: 66,
  speed: 0.6,
  opacity: 0.8,
  logoGlow: 2,
  grain: true,
  motion: "auto",
  logoVariant: "mono-red",
};

type Store = ThemeSettings & {
  set: (p: Partial<ThemeSettings>) => void;
  toggleEffect: (e: BgEffect) => void;
  applyPreset: (name: string) => void;
  reset: () => void;
};

export const useTheme = create<Store>()(
  persist(
    (set) => ({
      ...DEFAULT_THEME,
      set: (p) => set(p),
      toggleEffect: (e) =>
        set((s) => ({
          effects: s.effects.includes(e)
            ? s.effects.filter((x) => x !== e)
            : [...s.effects, e],
        })),
      applyPreset: (name) =>
        set({ ...(PRESETS[name] ?? {}), preset: name } as Partial<ThemeSettings>),
      reset: () => set({ ...DEFAULT_THEME }),
    }),
    { name: "meygod-theme-v1" }
  )
);

export function themeSummary(s: ThemeSettings): string {
  const hero = HERO_FONTS[s.heroFont as HeroFont] ?? HERO_FONTS.ruthless;
  const rank = RANK_FONTS[s.rankFont as RankFont] ?? RANK_FONTS.ruthless;
  const score = RANK_FONTS[s.scoreFont as RankFont] ?? RANK_FONTS.ruthless;
  const mey = MEY_FONTS[s.meyFont as MeyFont] ?? MEY_FONTS.chakra;
  const head = HEADING_FONTS[s.headingFont as HeadingFont] ?? HEADING_FONTS.cinzel;
  const body = BODY_FONTS[s.bodyFont as BodyFont] ?? BODY_FONTS.outfit;
  return [
    `Mey font: ${mey.label}`,
    `GOD font: ${hero.label} (${s.heroScale.toFixed(2)}x, overlap ${s.heroOverlap.toFixed(2)}em, spacing ${s.heroSpacing.toFixed(2)}em, color ${s.heroColor || "auto"})`,
    `Rank font: ${rank.label}`,
    `Score font: ${score.label}`,
    `Heading font: ${head.label}`,
    `Body font: ${body.label}`,
    `Accent: ${s.accent}`,
    `Tint: ${LIGHT_TINTS[s.lightTint].label}`,
    `FX: ${s.effects.join(", ") || "none"} (density ${s.density}, ${s.speed.toFixed(1)}x, ${Math.round(s.opacity * 100)}%)`,
    `Logo glow: ${LOGO_GLOWS[s.logoGlow]?.name ?? "?"}, variant ${s.logoVariant}`,
    `Motion: ${s.motion}`,
  ].join("\n");
}

/** Map store motion → MeyEye motion (MeyEye has no "calm"; treat as off). */
export function toEyeMotion(motion: ThemeSettings["motion"]): "auto" | "full" | "off" {
  return motion === "calm" || motion === "off" ? "off" : motion;
}

export function motionAllowed(motion: ThemeSettings["motion"]): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (typeof window !== "undefined" && motion === "auto") {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return true;
}
