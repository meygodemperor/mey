"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BgEffect = "march" | "sweep" | "ticks" | "spots" | "assembly" | "horizon" | "pulse" | "crowd" | "flag";

/** Poster / protest display faces for the "Vanguard" half — struggle-pink brutalism. */
export const HERO_FONTS = {
  anton: { label: "Anton", var: "var(--font-load-anton)" },
  archivo: { label: "Archivo Black", var: "var(--font-load-archivo)" },
  alfa: { label: "Alfa Slab", var: "var(--font-load-alfa)" },
  bebas: { label: "Bebas Neue", var: "var(--font-load-bebas)" },
  oswald: { label: "Oswald", var: "var(--font-load-oswald)" },
  russo: { label: "Russo One", var: "var(--font-load-russo)" },
  unbounded: { label: "Unbounded", var: "var(--font-load-unbounded)" },
  bricolage: { label: "Bricolage", var: "var(--font-load-bricolage)" },
  fraunces: { label: "Fraunces", var: "var(--font-load-fraunces)" },
  cinzeldec: { label: "Cinzel Decorative", var: "var(--font-load-cinzeldec)" },
} as const;
export type HeroFont = keyof typeof HERO_FONTS;

/** Vanguard tech faces for the "Mey" half. */
export const MEY_FONTS = {
  chakra: { label: "Chakra Petch", var: "var(--font-load-chakra)" },
  orbitron: { label: "Orbitron", var: "var(--font-load-orbitron)" },
  michroma: { label: "Michroma", var: "var(--font-load-michroma)" },
  syncopate: { label: "Syncopate", var: "var(--font-load-syncopate)" },
  oswald: { label: "Oswald", var: "var(--font-load-oswald)" },
} as const;
export type MeyFont = keyof typeof MEY_FONTS;

export const HEADING_FONTS = {
  fraunces: { label: "Fraunces", var: "var(--font-load-fraunces)" },
  cinzel: { label: "Cinzel", var: "var(--font-load-cinzel)" },
  anton: { label: "Anton", var: "var(--font-load-anton)" },
  unbounded: { label: "Unbounded", var: "var(--font-load-unbounded)" },
  bricolage: { label: "Bricolage", var: "var(--font-load-bricolage)" },
  oswald: { label: "Oswald", var: "var(--font-load-oswald)" },
} as const;
export type HeadingFont = keyof typeof HEADING_FONTS;

export const BODY_FONTS = {
  manrope: { label: "Manrope", var: "var(--font-load-manrope)" },
  inter: { label: "Inter", var: "var(--font-load-inter)" },
  outfit: { label: "Outfit", var: "var(--font-load-outfit)" },
  exo2: { label: "Exo 2", var: "var(--font-load-exo2)" },
} as const;
export type BodyFont = keyof typeof BODY_FONTS;

export const VOID_TINTS = {
  struggle: { label: "Struggle Night", bg: "#140309" },
  midnight: { label: "Midnight", bg: "#0a0208" },
  ember: { label: "Ember Hall", bg: "#1f0a12" },
} as const;
export type VoidTint = keyof typeof VOID_TINTS;

export const LOGO_GLOWS = [
  { name: "Off", css: "none" },
  { name: "Soft", css: "drop-shadow(0 0 10px rgba(255,0,102,0.45))" },
  { name: "Strong", css: "drop-shadow(0 0 18px rgba(255,0,102,0.55)) drop-shadow(0 0 64px rgba(255,0,102,0.35))" },
  { name: "Blaze", css: "drop-shadow(0 0 26px rgba(255,0,102,0.7)) drop-shadow(0 0 96px rgba(255,138,181,0.4))" },
] as const;

export type ThemeSettings = {
  preset: string;
  accent: string;
  accent2: string;
  meyFont: MeyFont;
  heroFont: HeroFont;
  headingFont: HeadingFont;
  bodyFont: BodyFont;
  heroScale: number;
  heroOverlap: number;
  heroSpacing: number;
  heroColor: string;
  voidTint: VoidTint;
  effects: BgEffect[];
  density: number; // 0-100 particle density
  speed: number; // 0-2x motion speed
  opacity: number; // 0-1 effect opacity
  sigilMix: number; // 0-1 glyphs among sparks
  logoGlow: number; // index into LOGO_GLOWS
  grain: boolean;
  motion: "auto" | "full" | "calm" | "off";
  logoVariant: "full" | "mono-white" | "mono-black";
};

export const PRESETS: Record<string, Partial<ThemeSettings>> = {
  HammerPink: { accent: "#ff0066", accent2: "#ff8ab5", voidTint: "struggle", effects: ["march", "sweep", "ticks", "assembly"] },
  StruggleNight: { accent: "#ff0066", accent2: "#fbe9ef", voidTint: "midnight", effects: ["sweep", "spots", "horizon"] },
  RallyRed: { accent: "#e11d48", accent2: "#ff8ab5", voidTint: "ember", effects: ["march", "spots", "assembly", "horizon"] },
  PaperMuster: { accent: "#ff0066", accent2: "#fbe9ef", voidTint: "struggle", effects: ["sweep", "ticks", "horizon"] },
};

export const DEFAULT_THEME: ThemeSettings = {
  preset: "HammerPink",
  accent: "#ff0066",
  accent2: "#ff8ab5",
  meyFont: "chakra",
  heroFont: "oswald",
  headingFont: "unbounded",
  bodyFont: "exo2",
  heroScale: 1.1,
  heroOverlap: -0.06,
  heroSpacing: -0.01,
  heroColor: "",
  voidTint: "ember",
  effects: ["horizon", "spots", "ticks", "march", "crowd", "sweep"],
  density: 69,
  speed: 0.7,
  opacity: 0.85,
  sigilMix: 0.25,
  logoGlow: 2,
  grain: true,
  motion: "full",
  logoVariant: "full",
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
    { name: "meyvanguard-theme-v1" }
  )
);

export function themeSummary(s: ThemeSettings): string {
  const hero = HERO_FONTS[s.heroFont as HeroFont] ?? HERO_FONTS.anton;
  const mey = MEY_FONTS[s.meyFont as MeyFont] ?? MEY_FONTS.chakra;
  const head = HEADING_FONTS[s.headingFont as HeadingFont] ?? HEADING_FONTS.fraunces;
  const body = BODY_FONTS[s.bodyFont as BodyFont] ?? BODY_FONTS.manrope;
  return [
    `Mey font: ${mey.label}`,
    `Vanguard font: ${hero.label} (${s.heroScale.toFixed(2)}x, overlap ${s.heroOverlap.toFixed(2)}em, spacing ${s.heroSpacing.toFixed(2)}em, color ${s.heroColor || "auto"})`,
    `Heading font: ${head.label}`,
    `Body font: ${body.label}`,
    `Accent: ${s.accent} / blush ${s.accent2}`,
    `Void: ${VOID_TINTS[s.voidTint].label}`,
    `FX: ${s.effects.join(", ") || "none"} (density ${s.density}, ${s.speed.toFixed(1)}x, ${Math.round(s.opacity * 100)}%, sigils ${Math.round(s.sigilMix * 100)}%)`,
    `Logo glow: ${LOGO_GLOWS[s.logoGlow]?.name ?? "?"}, variant ${s.logoVariant}`,
    `Motion: ${s.motion}`,
  ].join("\n");
}

export function motionAllowed(motion: ThemeSettings["motion"]): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (typeof window !== "undefined" && motion === "auto") {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return true;
}
