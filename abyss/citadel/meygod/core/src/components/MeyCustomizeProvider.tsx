"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { getBrand, type MeyEmblem } from "../brands";

/** A selectable font face — the app loads the font and passes its CSS var. */
export interface MeyFontOption {
  key: string;
  label: string;
  cssVar: string;
}

/** A selectable ambient background effect. */
export interface MeyEffectOption {
  id: string;
  label: string;
  hint: string;
}

/** Per-enterprise customization contract. The app supplies the catalogs. */
export interface MeyCustomizeConfig {
  /** localStorage key for persistence. */
  storageKey: string;
  /** Default brand for this app. */
  defaultBrand: MeyEmblem;
  /** Font catalogs per role. Keys index into the option arrays. */
  fonts: {
    heading: MeyFontOption[];
    body: MeyFontOption[];
    logo: MeyFontOption[];
    hero: MeyFontOption[];
  };
  /** Ambient effects offered by the app. */
  effects: MeyEffectOption[];
  /** Named broad presets (applied on top of the brand). */
  presets: Record<string, Partial<MeyThemeState>>;
  /** Default preset name. */
  defaultPreset: string;
  /**
   * Exact default theme for this app — merged last over the brand base and
   * font/effect defaults. This is how an enterprise pins its canonical setup
   * (fonts, effects, density, motion, glow) instead of shipping raw defaults.
   */
  defaults?: Partial<MeyThemeState>;
}

/** The live theme state. MeyBrand base is broad; these are exact overrides. */
export interface MeyThemeState {
  brand: MeyEmblem;
  preset: string;
  accent: string;
  accent2: string;
  headingFont: string;
  bodyFont: string;
  logoFont: string;
  heroFont: string;
  effects: string[];
  density: number;
  speed: number;
  opacity: number;
  motion: "auto" | "full" | "calm" | "off";
  grain: boolean;
  logoGlow: number;
}

/** Glow presets for the wordmark / hero eye. Accent-tinted (pink for vanguard,
 * red for meygod, …) so the glow always matches the theme. */
export const MEY_LOGO_GLOWS = [
  { name: "Off", css: "none" },
  {
    name: "Soft",
    css: "drop-shadow(0 0 10px color-mix(in srgb, var(--color-accent) 50%, transparent))",
  },
  {
    name: "Strong",
    css: "drop-shadow(0 0 18px color-mix(in srgb, var(--color-accent) 60%, transparent)) drop-shadow(0 0 48px color-mix(in srgb, var(--color-accent) 30%, transparent))",
  },
  {
    name: "Blaze",
    css: "drop-shadow(0 0 26px color-mix(in srgb, var(--color-accent) 75%, transparent)) drop-shadow(0 0 84px color-mix(in srgb, var(--color-accent) 40%, transparent))",
  },
] as const;

interface MeyCustomizeContextValue {
  config: MeyCustomizeConfig;
  theme: MeyThemeState;
  /** Merged brand base + customization overrides — apply on the app wrapper. */
  cssVars: CSSProperties;
  set: (patch: Partial<MeyThemeState>) => void;
  toggleEffect: (id: string) => void;
  applyPreset: (name: string) => void;
  applyBrand: (name: MeyEmblem) => void;
  reset: () => void;
  hydrated: boolean;
}

const MeyCustomizeContext = createContext<MeyCustomizeContextValue | null>(null);

function buildDefaults(config: MeyCustomizeConfig): MeyThemeState {
  const v = getBrand(config.defaultBrand);
  const firstEffect = v.background.effects?.[0];
  return {
    brand: config.defaultBrand,
    preset: config.defaultPreset,
    accent: (v.cssVars as Record<string, string>)["--color-accent"] ?? "#ff0606",
    accent2: (v.cssVars as Record<string, string>)["--color-accent-2"] ?? "#ff3939",
    headingFont: config.fonts.heading[0]?.key ?? "",
    bodyFont: config.fonts.body[0]?.key ?? "",
    logoFont: config.fonts.logo[0]?.key ?? "",
    heroFont: config.fonts.hero[0]?.key ?? "",
    effects: v.background.effects ?? (firstEffect ? [firstEffect] : []),
    density: 66,
    speed: 0.7,
    opacity: 0.85,
    motion: "auto",
    grain: true,
    logoGlow: 2,
    ...config.defaults,
  };
}

function fontVar(list: MeyFontOption[], key: string): string | undefined {
  return list.find((f) => f.key === key)?.cssVar;
}

/**
 * MeyCustomizeProvider — the brand-aware theme engine.
 *
 * Holds the live theme state, persists it to localStorage, and applies it as
 * CSS custom properties on <html>. This is the bridge between the customize
 * UI (MeyCustomizeTab / MeyCustomize) and every Mey* component.
 */
export function MeyCustomizeProvider({
  config,
  children,
}: {
  config: MeyCustomizeConfig;
  children: ReactNode;
}) {
  const defaults = useMemo(() => buildDefaults(config), [config]);
  const [theme, setTheme] = useState<MeyThemeState>(defaults);
  const [hydrated, setHydrated] = useState(false);
  const configRef = useRef(config);
  configRef.current = config;

  // Hydrate from localStorage on mount. Dual-reads the pre-rename `variant`
  // key so existing users keep their theme after the brand rename.
  // Stored effects are validated against this config's known effect ids:
  // a stale key from an older shape (or another app reusing the key)
  // must never silently unmount ambient layers.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(config.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MeyThemeState> & { variant?: MeyEmblem };
        const { variant, effects: storedRaw, ...rest } = parsed;
        const known = new Set(config.effects.map((e) => e.id));
        const stored = Array.isArray(storedRaw)
          ? storedRaw.filter((id) => known.has(id))
          : undefined;
        // An empty stored list is stale, not a choice (there is no UI that
        // produces it) — fall back to defaults so ambient layers survive.
        // NOTE: `effects` is destructured out of `rest` above; spreading
        // `rest` must never reintroduce the stale list.
        const effects = stored?.length ? stored : undefined;
        setTheme((prev) => ({
          ...prev,
          ...rest,
          ...(effects ? { effects } : {}),
          ...(variant && !rest.brand ? { brand: variant } : {}),
        }));
      }
    } catch {
      /* private mode / corrupt */
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.storageKey]);

  // Persist on change.
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(config.storageKey, JSON.stringify(theme));
    } catch {
      /* ignore */
    }
  }, [theme, hydrated, config.storageKey]);

  // Apply the merged brand + customization vars, scoped to the app wrapper.
  // We never write palette values onto <html> — that would override the theme
  // globally. The wrapper inherits these custom properties instead.
  const cssVars = useMemo(() => {
    const v = getBrand(theme.brand);
    const base = v.cssVars as Record<string, string>;
    const heading = fontVar(config.fonts.heading, theme.headingFont);
    const body = fontVar(config.fonts.body, theme.bodyFont);
    const logo = fontVar(config.fonts.logo, theme.logoFont);
    const hero = fontVar(config.fonts.hero, theme.heroFont);
    const merged: Record<string, string> = {
      ...base,
      "--color-accent": theme.accent,
      "--color-accent-2": theme.accent2,
      "--mey-density": String(theme.density),
      "--mey-speed": String(theme.speed),
      "--mey-opacity": String(theme.opacity),
      "--mark-glow": MEY_LOGO_GLOWS[theme.logoGlow]?.css ?? "none",
    };
    if (heading) merged["--font-heading"] = heading;
    if (body) merged["--font-body"] = body;
    if (logo) merged["--font-logo"] = logo;
    if (hero) merged["--font-hero"] = hero;
    return merged as CSSProperties;
  }, [theme, config.fonts]);

  // Only data attributes go on <html> — additive hooks for CSS selectors.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.brand = theme.brand;
    root.dataset.motion = theme.motion;
    root.dataset.grain = theme.grain ? "on" : "off";
  }, [theme.brand, theme.motion, theme.grain]);

  const set = useCallback((patch: Partial<MeyThemeState>) => {
    setTheme((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleEffect = useCallback((id: string) => {
    setTheme((prev) => ({
      ...prev,
      effects: prev.effects.includes(id)
        ? prev.effects.filter((x) => x !== id)
        : [...prev.effects, id],
    }));
  }, []);

  const applyPreset = useCallback(
    (name: string) => {
      const p = configRef.current.presets[name];
      setTheme((prev) => ({ ...prev, ...(p ?? {}), preset: name }));
    },
    []
  );

  const applyBrand = useCallback((name: MeyEmblem) => {
    const v = getBrand(name);
    const base = v.cssVars as Record<string, string>;
    setTheme((prev) => ({
      ...prev,
      brand: name,
      accent: base["--color-accent"] ?? prev.accent,
      accent2: base["--color-accent-2"] ?? prev.accent2,
      effects: v.background.effects ?? prev.effects,
    }));
  }, []);

  const reset = useCallback(() => {
    setTheme(buildDefaults(configRef.current));
  }, []);

  const value = useMemo<MeyCustomizeContextValue>(
    () => ({ config, theme, cssVars, set, toggleEffect, applyPreset, applyBrand, reset, hydrated }),
    [config, theme, cssVars, set, toggleEffect, applyPreset, applyBrand, reset, hydrated]
  );

  return (
    <MeyCustomizeContext.Provider value={value}>
      {children}
    </MeyCustomizeContext.Provider>
  );
}

/** Read the live customize state. Must be inside MeyCustomizeProvider. */
export function useMeyCustomize(): MeyCustomizeContextValue {
  const ctx = useContext(MeyCustomizeContext);
  if (!ctx) {
    throw new Error("useMeyCustomize must be used within <MeyCustomizeProvider>");
  }
  return ctx;
}
