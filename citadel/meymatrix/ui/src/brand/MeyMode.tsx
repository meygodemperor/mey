"use client";

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { MeyElement } from "../elements";
import { useMeyElement } from "../provider/MeyProvider";
import { getElementTheme } from "./registry";
import type { MeyMode } from "./types";

const STORAGE_KEY = "meymatrix-mode-v1";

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
  const [mode, setModeState] = useState<MeyMode>(() => clamp(defaultMode));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { mode?: unknown };
        if (parsed.mode === "dark" || parsed.mode === "light") setModeState(clamp(parsed.mode));
      }
    } catch {
      // private mode — stay default
    }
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
 * resolve dark→tokens, light→tokensAlt. */
export function themeVarsFor(element: MeyElement, mode: MeyMode): CSSProperties {
  const theme = getElementTheme(element);
  if (theme.modes.length === 1) return { ...theme.tokens, ...theme.extras };
  return { ...(mode === "light" ? (theme.tokensAlt ?? theme.tokens) : theme.tokens), ...theme.extras };
}
