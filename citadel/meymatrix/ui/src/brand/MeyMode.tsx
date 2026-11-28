"use client";

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { MeyElement } from "../elements";
import { useMeyElement } from "../provider/MeyProvider";
import { getElementTheme } from "./registry";
import { elementFontVars } from "./fonts";
import type { MeyMode } from "./types";

const STORAGE_KEY = "meymatrix-mode-v1";

/** Stored mode wins on first render — lazy so even dual-mode elements never
 * flash the canonical default. SSR stays default (no localStorage). */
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
}

const MeyModeContext = createContext<MeyModeState>({ mode: "dark", supported: ["dark", "light"], setMode: () => {} });

/** Read the ambient mode. Safe standalone — defaults to dark, never throws. */
export function useMeyMode(): MeyModeState {
  return useContext(MeyModeContext);
}

export interface MeyModeProviderProps {
  /** Element whose supported modes clamp this scope. Defaults to MeyProvider. */
  element?: MeyElement;
  defaultMode?: MeyMode;
  children: ReactNode;
}

/**
 * Mode scope. Emits a `data-mode` wrapper ONLY — no tokens. Theme vars
 * live in override roots (self-spread); the fallback inherits ambient
 * tokens and must never be tinted by this scope.
 */
export function MeyModeProvider({ element: elementProp, defaultMode = "dark", children }: MeyModeProviderProps) {
  const element = elementProp ?? useMeyElement();
  const supported = element ? getElementTheme(element).modes : (["dark", "light"] as MeyMode[]);
  const clamp = (m: MeyMode): MeyMode => (supported.includes(m) ? m : supported[0]);
  const [mode, setModeState] = useState<MeyMode>(() => readStoredMode(clamp, clamp(defaultMode)));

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
  }, [element]);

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
    <div data-mey-mode data-mode={mode}>
      {children}
    </div>
  );
}

/** Vars for an element + mode. Single-mode elements resolve to their ONE
 * set unconditionally — no ambient mode can tint them. Dual elements
 * resolve by canonical position: the first supported mode uses `tokens`,
 * the other uses `tokensAlt`. Element fonts resolve first; explicit theme
 * extras (brand font overrides) still win. */
export function themeVarsFor(element: MeyElement, mode: MeyMode): CSSProperties {
  const theme = getElementTheme(element);
  const fonts = elementFontVars(element);
  if (theme.modes.length === 1) return { ...fonts, ...theme.tokens, ...theme.extras };
  const set = mode === theme.modes[0] ? theme.tokens : (theme.tokensAlt ?? theme.tokens);
  return { ...fonts, ...set, ...theme.extras };
}

/** The element's canonical accent. */
export function elementAccent(element: MeyElement): string {
  const accent = (getElementTheme(element).extras as Record<string, string> | undefined)?.["--color-accent"];
  return accent ?? "#737373";
}

/** Element tokens + accent for a component that self-scopes its theme. */
export function useMeyElementTheme(element: MeyElement): {
  mode: MeyMode;
  accent: string;
  vars: CSSProperties;
} {
  const { mode } = useMeyMode();
  return { mode, accent: elementAccent(element), vars: themeVarsFor(element, mode) };
}
