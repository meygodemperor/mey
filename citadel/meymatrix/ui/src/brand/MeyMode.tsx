"use client";

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ELEMENTS, type MeyElement } from "../elements";
import { useMeyElement } from "../provider/MeyProvider";
import { getElementTheme } from "./registry";
import { elementFontVars } from "./fonts";
import { PACK_LEGACY_TOKENS } from "./packs.gen";
import { getMeyTheme } from "./themes";
import type { MeyMode } from "./types";

const STORAGE_KEY = "meymatrix-mode-v1";

/** Read the persisted mode, clamped. Called ONLY from the mount effect:
 * reading it in the state initializer made the first client render
 * diverge from SSR whenever the stored mode differed from canonical,
 * hydration then bailed to the server (canonical) state and the stored
 * mode was lost on every fresh load. The initializer stays canonical so
 * server and hydration renders match; the mount effect flips to the
 * stored mode right after. */
function readStoredMode(clamp: (m: MeyMode) => MeyMode, fallback: MeyMode): MeyMode {
  try {
    if (typeof window === "undefined" || typeof localStorage === "undefined") return fallback;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { mode?: unknown };
    if (parsed.mode === "dark" || parsed.mode === "light") return clamp(parsed.mode);
  } catch {
    // private mode or corrupt — stay default
  }
  return fallback;
}

export interface MeyModeState {
  mode: MeyMode;
  supported: MeyMode[];
  setMode: (mode: MeyMode) => void;
  /**
   * Explicit `theme=` pack bound at this scope (MeyShell/MeyTheme), if
   * any. Self-scoping components (MeyButton, MeyCard, …) read it via
   * useMeyElementTheme so the PACK's vars win over the identity
   * element's inline bag — an explicit pack must never be overridden
   * by a component's own element tokens (the charge-light-on-fire bug).
   */
  packId?: string;
}

const MeyModeContext = createContext<MeyModeState>({ mode: "dark", supported: ["dark", "light"], setMode: () => {} });

/** Read the ambient mode. Safe standalone — defaults to dark, never throws. */
export function useMeyMode(): MeyModeState {
  return useContext(MeyModeContext);
}

export interface MeyModeProviderProps {
  /** Element whose supported modes clamp this scope. Defaults to MeyProvider. */
  element?: MeyElement;
  /**
   * Supported-modes override, winning over the element theme's modes.
   * MeyTheme/MeyShell pass the bound pack's modes here when `theme=` is
   * explicit: a dual-mode pack bound to a single-mode element (arcade →
   * fire) must not be clamped back to the element's one mode.
   */
  supported?: MeyMode[];
  /**
   * Explicit theme-pack id bound at this scope. Published on the mode
   * context so self-scoping components paint the pack bag (see
   * MeyModeState.packId). Inherited from an outer provider when omitted,
   * so an element-only inner scope never silently drops the pack.
   */
  packId?: string;
  defaultMode?: MeyMode;
  children: ReactNode;
}

/**
 * Mode scope. Provides mode state via context AND emits a `data-mode`
 * wrapper — no tokens. Theme vars live in override roots (self-spread);
 * the fallback inherits ambient tokens and must never be tinted here.
 */
export function MeyModeProvider({ element: elementProp, supported: supportedProp, packId: packIdProp, defaultMode, children }: MeyModeProviderProps) {
  const element = elementProp ?? useMeyElement();
  // Inherit the pack binding from an outer scope when this one doesn't
  // rebind it — nested element-only providers must not drop the pack.
  const parentPackId = useContext(MeyModeContext).packId;
  const packId = packIdProp ?? parentPackId;
  const supported = supportedProp ?? (element ? getElementTheme(element).modes : (["dark", "light"] as MeyMode[]));
  const clamp = (m: MeyMode): MeyMode => (supported.includes(m) ? m : supported[0]);
  const [mode, setModeState] = useState<MeyMode>(() => clamp(defaultMode ?? supported[0]));

  useEffect(() => {
    setModeState((prev) => {
      const stored = readStoredMode(clamp, prev);
      return stored === prev ? prev : stored;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setModeState((m) => clamp(m));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [element, supportedProp]);

  const setMode = (m: MeyMode) => {
    const next = clamp(m);
    setModeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: next }));
    } catch {
      // private mode — state still applies
    }
  };

  return (
    <MeyModeContext.Provider value={{ mode, supported, setMode, packId }}>
      <div data-mey-mode data-mode={mode}>
        {children}
      </div>
    </MeyModeContext.Provider>
  );
}

/**
 * The L2 runtime bridge — semantic tokens derived from the legacy tokens
 * `themeVarsFor` already emits. Values are var references, so they track
 * whatever the element/customize layers resolved. When the base theme CSS
 * is wired into an app (Phase 3), these same names exist as real
 * declarations and the bridge simply stops being the only source.
 */
export const MEY_L2_BRIDGE: CSSProperties = {
  "--mey-bg": "var(--background, #0a0a0a)",
  "--mey-surface": "var(--card, #141414)",
  "--mey-surface-muted": "var(--secondary, #262626)",
  "--mey-overlay": "var(--popover, #141414)",
  "--mey-line": "var(--border, rgba(255, 255, 255, 0.1))",
  "--mey-line-strong": "var(--input, rgba(255, 255, 255, 0.15))",
  "--mey-text": "var(--foreground, #fafafa)",
  "--mey-text-muted": "var(--muted-foreground, #a3a3a3)",
  "--mey-text-contrast": "var(--primary-foreground, #fafafa)",
  "--mey-accent": "var(--primary, #737373)",
  "--mey-accent-ink": "var(--primary-foreground, #fafafa)",
  "--mey-highlight": "var(--accent, #262626)",
  "--mey-highlight-ink": "var(--accent-foreground, #fafafa)",
  "--mey-ring": "var(--ring, #737373)",
  "--mey-danger": "var(--destructive, #e04a4a)",
  "--mey-success": "var(--success, #3fb68b)",
  "--mey-warning": "var(--warning, #f5a623)",
  "--mey-info": "var(--info, #58a6ff)",
  "--mey-element-accent": "var(--color-accent, #737373)",
  "--mey-radius-md": "var(--radius, 0.625rem)",
  "--mey-font-heading": "var(--font-heading, Inter)",
  "--mey-font-body": "var(--font-body, Inter)",
  "--mey-font-label": "var(--font-label, var(--font-heading, Inter))",
  "--mey-font-logo": "var(--font-logo, var(--font-heading, Inter))",
  "--mey-font-mono": "var(--font-mono, ui-monospace)",
} as CSSProperties;

/** Vars for an element + mode. Single-mode elements resolve to their ONE
 * set unconditionally — no ambient mode can tint them. Dual elements
 * resolve by canonical position: the first supported mode uses `tokens`,
 * the other uses `tokensAlt`. Element fonts resolve first; explicit theme
 * extras (brand font overrides) still win.
 *
 * The result also carries the L2 runtime bridge: every `--mey-*` semantic
 * token derives from the legacy tokens in the same output, so slotted
 * components (e.g. the button contract) resolve inside any app with a
 * MeyProvider/MeyShell — zero app CSS changes required until the theme
 * packs are wired (plan §3.3). */
export function themeVarsFor(element: MeyElement, mode: MeyMode, packId?: string): CSSProperties {
  const theme = getElementTheme(element);
  const fonts = elementFontVars(element);
  // Pack-bound resolution (explicit `theme=` on MeyTheme/MeyShell): the
  // pack's generated legacy bag wins over the identity element's tokens
  // AND extras — a dual-mode pack on a single-mode element (arcade →
  // fire) paints its own light register instead of the element's dark set.
  // Bag selection mirrors the pack CSS: canonical block for modes[0], the
  // per-mode block otherwise. Unknown packs fall through to element data.
  const pack = packId ? PACK_LEGACY_TOKENS[packId] : undefined;
  // Cross-element rule (2026-12-18): an ambient pack paints only its
  // identity element's surfaces. Resolving any OTHER element (an eye
  // tag voicing its own element inside a pack-bound shell) ignores the
  // bag entirely — that element's fonts, accent and register stay its
  // own. Identity-less packs ("any") keep the bag as fallback voice.
  const packIdentity = packId ? getMeyTheme(packId)?.identity : undefined;
  const crossElement =
    !!pack && !!packIdentity && packIdentity !== "any" && packIdentity !== element;
  if (pack && !crossElement) {
    const packModes = getMeyTheme(packId!)?.modes;
    const canonicalMode = packModes?.[0];
    const bag = (mode === canonicalMode ? pack.canonical : (pack[mode] ?? pack.canonical)) as CSSProperties;
    const elementSet =
      theme.modes.length === 1
        ? theme.tokens
        : mode === theme.modes[0]
          ? theme.tokens
          : (theme.tokensAlt ?? theme.tokens);
    // On-accent ink is element-owned (2026-12-18 sun regression): the
    // pack bag must never repaint --primary-foreground where the identity
    // element can voice the pack's modes — sun's solid eye-tag text went
    // near-black on orange when the flare bag's ink overrode sun's white.
    // Packs that exceed the element's modes (arcade light on dark-only
    // fire) keep bag ink: there is no element register to own it.
    const elementOwnsInk = (packModes ?? []).every((m) => theme.modes.includes(m));
    const ink =
      (theme.extras as Record<string, unknown>)["--primary-foreground"] ??
      (elementSet as Record<string, unknown>)["--primary-foreground"];
    return {
      ...fonts,
      ...elementSet,
      ...theme.extras,
      ...bag,
      ...(elementOwnsInk && ink !== undefined ? { "--primary-foreground": ink } : {}),
      ...MEY_L2_BRIDGE,
      colorScheme: mode,
    };
  }
  // Cross-element resolution re-pins --primary to the element accent:
  // builtin element tokens spread their pack bag AFTER themedTokens, so
  // the bag register --primary (e.g. depot #b42318) would otherwise
  // overwrite the element accent (cross #ff0606) in foreign-element
  // surfaces like scorecard grade tags. themedTokens' invariant is
  // "accent as --primary" — restore it here. Identity/pack-bound
  // resolution above keeps the bag register (pack-voiced apps).
  const primaryPin = crossElement ? { "--primary": elementAccent(element) } : {};
  if (theme.modes.length === 1) {
    return { ...fonts, ...theme.tokens, ...theme.extras, ...primaryPin, ...MEY_L2_BRIDGE, colorScheme: theme.modes[0] };
  }
  const canonical = mode === theme.modes[0];
  const set = canonical ? theme.tokens : (theme.tokensAlt ?? theme.tokens);
  const resolvedMode = canonical || !theme.tokensAlt ? theme.modes[0] : theme.modes[1];
  return { ...fonts, ...set, ...theme.extras, ...primaryPin, ...MEY_L2_BRIDGE, colorScheme: resolvedMode };
}

/** The element's canonical accent. */
export function elementAccent(element: MeyElement): string {
  const canonical = ELEMENTS.find((e) => e.id === element)?.accent;
  if (canonical) return canonical;
  const accent = (getElementTheme(element).extras as Record<string, string> | undefined)?.["--color-accent"];
  return accent ?? "#737373";
}

/**
 * Element tokens + accent for a component that self-scopes its theme.
 * When the ambient scope binds an explicit pack (`theme=` on
 * MeyShell/MeyTheme), the pack bag wins — an explicit packId argument
 * overrides the ambient binding; element-only usage (no pack anywhere)
 * resolves exactly as before.
 */
export function useMeyElementTheme(element: MeyElement, packIdOverride?: string): {
  mode: MeyMode;
  accent: string;
  vars: CSSProperties;
} {
  const { mode, packId } = useMeyMode();
  const vars = themeVarsFor(element, mode, packIdOverride ?? packId);
  const packAccent = (vars as Record<string, unknown>)["--color-accent"];
  return { mode, accent: typeof packAccent === "string" ? packAccent : elementAccent(element), vars };
}
