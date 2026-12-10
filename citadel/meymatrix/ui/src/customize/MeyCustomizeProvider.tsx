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
import { type MeyElement } from "../elements";
import { getElementTheme } from "../brand/registry";
import { elementAccent } from "../brand/MeyMode";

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

/**
 * Per-element customization contract. The app supplies the catalogs.
 * The element axis replaces meygod's enterprise `brand` axis: the
 * `defaultElement` is the app's home element (e.g. `"fire"` for MeyCult).
 */
export interface MeyCustomizeConfig {
  /** localStorage key for persistence. */
  storageKey: string;
  /** Default element for this app. */
  defaultElement: MeyElement;
  /** Font catalogs per role. Keys index into the option arrays. */
  fonts: {
    heading: MeyFontOption[];
    body: MeyFontOption[];
    logo: MeyFontOption[];
    hero: MeyFontOption[];
  };
  /** Ambient effects offered by the app. */
  effects: MeyEffectOption[];
  /** Named broad presets (applied on top of the element theme). */
  presets: Record<string, Partial<MeyCustomizeState>>;
  /** Default preset name. */
  defaultPreset: string;
  /** Exact default theme for this app — merged last. */
  defaults?: Partial<MeyCustomizeState>;
}

/** The live theme state. The element theme is broad; these are exact overrides. */
/** Runtime customize state. Renamed from the colliding `MeyCustomizeState` when
 * the theme registry landed; the old name remains as a deprecated alias. */
export interface MeyCustomizeState {
  element: MeyElement;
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

/** Glow presets for the lockups / hero eye. Accent-tinted so the glow
 * always matches the theme. */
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
  theme: MeyCustomizeState;
  /** Customization overrides — merged over the element theme by `MeyShell`. */
  cssVars: CSSProperties;
  set: (patch: Partial<MeyCustomizeState>) => void;
  toggleEffect: (id: string) => void;
  applyPreset: (name: string) => void;
  applyElement: (name: MeyElement) => void;
  reset: () => void;
  hydrated: boolean;
}

/** @deprecated Renamed to MeyCustomizeState. */
export type MeyThemeState = MeyCustomizeState;

const MeyCustomizeContext = createContext<MeyCustomizeContextValue | null>(null);

function baseExtras(element: MeyElement): Record<string, string> {
  const extras = getElementTheme(element).extras as Record<string, string> | undefined;
  return extras ?? {};
}

function buildDefaults(config: MeyCustomizeConfig): MeyCustomizeState {
  const extras = baseExtras(config.defaultElement);
  const fallbackAccent = elementAccent(config.defaultElement);
  return {
    element: config.defaultElement,
    preset: config.defaultPreset,
    accent: extras["--color-accent"] ?? fallbackAccent,
    accent2:
      extras["--color-accent2"] ??
      extras["--color-accent-2"] ??
      extras["--color-accent"] ??
      fallbackAccent,
    headingFont: config.fonts.heading[0]?.key ?? "",
    bodyFont: config.fonts.body[0]?.key ?? "",
    logoFont: config.fonts.logo[0]?.key ?? "",
    heroFont: config.fonts.hero[0]?.key ?? "",
    effects: config.effects.map((e) => e.id),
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
 * MeyCustomizeProvider — the element-aware theme engine.
 *
 * Holds the live theme state, persists it to localStorage, and applies it as
 * CSS custom properties on the app wrapper. This is the bridge between the
 * customize UI and every Mey* component.
 */
export function MeyCustomizeProvider({
  config,
  children,
}: {
  config: MeyCustomizeConfig;
  children: ReactNode;
}) {
  const defaults = useMemo(() => buildDefaults(config), [config]);
  const [theme, setTheme] = useState<MeyCustomizeState>(defaults);
  const [hydrated, setHydrated] = useState(false);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(config.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MeyCustomizeState> & { brand?: MeyElement };
        const { brand, effects: storedRaw, ...rest } = parsed;
        const known = new Set(config.effects.map((e) => e.id));
        const stored = Array.isArray(storedRaw)
          ? storedRaw.filter((id) => known.has(id))
          : undefined;
        const effects = stored?.length ? stored : undefined;
        setTheme((prev) => ({
          ...prev,
          ...rest,
          ...(effects ? { effects } : {}),
          ...(brand && !rest.element ? { element: brand } : {}),
        }));
      }
    } catch {
      /* private mode / corrupt */
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(config.storageKey, JSON.stringify(theme));
    } catch {
      /* ignore */
    }
  }, [theme, hydrated, config.storageKey]);

  const cssVars = useMemo(() => {
    const heading = fontVar(config.fonts.heading, theme.headingFont);
    const body = fontVar(config.fonts.body, theme.bodyFont);
    const logo = fontVar(config.fonts.logo, theme.logoFont);
    const hero = fontVar(config.fonts.hero, theme.heroFont);
    const merged: Record<string, string> = {
      "--color-accent": theme.accent,
      "--color-accent2": theme.accent2,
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

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.element = theme.element;
    root.dataset.motion = theme.motion;
    root.dataset.grain = theme.grain ? "on" : "off";
  }, [theme.element, theme.motion, theme.grain]);

  const set = useCallback((patch: Partial<MeyCustomizeState>) => {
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

  const applyPreset = useCallback((name: string) => {
    const p = configRef.current.presets[name];
    setTheme((prev) => ({ ...prev, ...(p ?? {}), preset: name }));
  }, []);

  const applyElement = useCallback((name: MeyElement) => {
    const extras = baseExtras(name);
    setTheme((prev) => ({
      ...prev,
      element: name,
      accent: extras["--color-accent"] ?? prev.accent,
      accent2: extras["--color-accent2"] ?? extras["--color-accent-2"] ?? prev.accent2,
    }));
  }, []);

  const reset = useCallback(() => {
    setTheme(buildDefaults(configRef.current));
  }, []);

  const value = useMemo<MeyCustomizeContextValue>(
    () => ({ config, theme, cssVars, set, toggleEffect, applyPreset, applyElement, reset, hydrated }),
    [config, theme, cssVars, set, toggleEffect, applyPreset, applyElement, reset, hydrated],
  );

  return <MeyCustomizeContext.Provider value={value}>{children}</MeyCustomizeContext.Provider>;
}

/** Read the live customize state, or null when no provider is mounted —
 * for components that must also render standalone (docs previews, embeds). */
export function useMeyCustomizeOptional(): MeyCustomizeContextValue | null {
  return useContext(MeyCustomizeContext);
}

/** Read the live customize state. Must be inside MeyCustomizeProvider. */
export function useMeyCustomize(): MeyCustomizeContextValue {
  const ctx = useMeyCustomizeOptional();
  if (!ctx) {
    throw new Error("useMeyCustomize must be used within <MeyCustomizeProvider>");
  }
  return ctx;
}
