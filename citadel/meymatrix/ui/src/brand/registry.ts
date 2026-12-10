import type { ComponentType } from "react";
import { ELEMENT_THEMES, genericTheme } from "./builtin";
import { MEY_COMPONENT_KEYS, type MeyComponentKey } from "./keys.gen";
import type { MeyElementTheme } from "./types";

/**
 * Element-brand registry. The element IS the brand: twelve themes, one
 * axis. Overrides resolve per element; anything unfilled renders the
 * generic fallback. Unknown elements fall back to neutral — never throw.
 *
 * MeyComponentKey is generated (keys.gen.ts from mey.manifest.mjs), so the
 * slot list can never drift from the manifest.
 */

const extras = new Map<string, MeyElementTheme>();

/** Runtime theme registration (future use) — built-ins live in builtin.ts. */
export function registerElementTheme(theme: MeyElementTheme): MeyElementTheme {
  extras.set(theme.element, theme);
  return theme;
}

export function getElementTheme(element: string): MeyElementTheme {
  return extras.get(element) ?? (ELEMENT_THEMES as Record<string, MeyElementTheme>)[element] ?? genericTheme(element);
}

export function listElementThemes(): MeyElementTheme[] {
  return (Object.keys(ELEMENT_THEMES) as (keyof typeof ELEMENT_THEMES)[]).map((e) => getElementTheme(e));
}

export type { MeyComponentKey } from "./keys.gen";
export { MEY_COMPONENT_KEYS } from "./keys.gen";

/** Override for this element, else the generic fallback. */
export function resolveMeyComponent<T>(element: string, key: MeyComponentKey, Fallback: ComponentType<T>): ComponentType<T> {
  const override = getElementTheme(element).components?.[key] as ComponentType<T> | undefined;
  return override ?? Fallback;
}
