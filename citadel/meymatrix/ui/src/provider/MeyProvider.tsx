"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { MeyElement } from "../elements";

const MeyElementContext = createContext<MeyElement | undefined>(undefined);

export interface MeyProviderProps {
  /** App-wide default element for every Mey component in the tree. */
  element: MeyElement;
  children: ReactNode;
}

/** Set the app-wide Mey element. Innermost provider wins. */
export function MeyProvider({ element, children }: MeyProviderProps) {
  return <MeyElementContext.Provider value={element}>{children}</MeyElementContext.Provider>;
}

/** Read the ambient Mey element, if any provider set one. */
export function useMeyElement(): MeyElement | undefined {
  return useContext(MeyElementContext);
}

/** Explicit prop wins, else provider, else throw — never guess among the elements.
 * Generic over the element type so a component that needs a core element
 * narrows to `MeyCoreElement` while a title may stay `MeyElement`. */
export function resolveMeyElement<E extends MeyElement = MeyElement>(
  prop: E | undefined,
  ctx: MeyElement | undefined,
  component: string,
): E {
  if (prop !== undefined) return prop;
  if (ctx !== undefined) return ctx as E;
  throw new Error(
    `${component}: no element — pass the element prop or wrap the tree in <MeyProvider element={...}>.`,
  );
}
