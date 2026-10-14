"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { MeyEmblem } from "../brands";

/**
 * MeyBrandContext — the active enterprise brand for a component tree.
 *
 * `MeyEye` and related sigil components read this to pick up an enterprise's
 * defaults (e.g. the MeyGod sticker skin) without every call site threading a
 * prop. Apps wrap their tree in <MeyBrandProvider brand="meygod">. Without
 * a provider, components fall back to their built-in defaults — so other
 * enterprises are unaffected until they opt in.
 */
const MeyBrandContext = createContext<MeyEmblem | undefined>(undefined);

export interface MeyBrandProviderProps {
  /** The enterprise brand whose defaults this subtree inherits. */
  brand: MeyEmblem;
  children: ReactNode;
}

export function MeyBrandProvider({ brand, children }: MeyBrandProviderProps) {
  return <MeyBrandContext.Provider value={brand}>{children}</MeyBrandContext.Provider>;
}

/** The active enterprise brand, or undefined when no provider is mounted. */
export function useMeyBrand(): MeyEmblem | undefined {
  return useContext(MeyBrandContext);
}
