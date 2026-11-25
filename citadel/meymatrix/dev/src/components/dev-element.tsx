"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { isMeyCoreElement, type MeyCoreElement } from "@meymatrix/ui/elements";

const STORAGE_KEY = "meymatrix-dev-element-v1";

interface DevElementState {
  element: MeyCoreElement;
  setElement: (element: MeyCoreElement) => void;
  /** True once localStorage has been read. Instanced pickers use this to
   * seed their own selection without following later global changes. */
  ready: boolean;
}

const DevElementContext = createContext<DevElementState | null>(null);

/** The site-wide element selection. Persists between component pages and
 * reloads; the whole dev chrome and page content follow it. */
export function DevElementProvider({ children }: { children: ReactNode }) {
  const [element, setElement] = useState<MeyCoreElement>("shadow");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isMeyCoreElement(saved)) setElement(saved);
    } catch {
      // private mode — keep the default
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, element);
    } catch {
      // private mode — state still applies
    }
  }, [element, ready]);

  return (
    <DevElementContext.Provider value={{ element, setElement, ready }}>
      {children}
    </DevElementContext.Provider>
  );
}

export function useDevElement(): DevElementState {
  const ctx = useContext(DevElementContext);
  if (!ctx) throw new Error("useDevElement: must be inside <DevElementProvider>.");
  return ctx;
}
