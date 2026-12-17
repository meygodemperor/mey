import type { ComponentType } from "react";
import { ELEMENT_THEMES, WAY_THEME, genericTheme } from "./builtin";
import type { MeyComponentKey } from "./keys.gen";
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

/**
 * Runtime theme registration. Merges with any existing registration for the
 * same element instead of replacing it — tokens/extras/components/nav are
 * shallow-merged, so a later stub registration can never clobber a full
 * theme (the `way` double-registration bug, F2.11). Built-ins live in
 * builtin.ts; the wordmark-only `way` theme is WAY_THEME there and resolves
 * through the fallback in getElementTheme — no component module registers it.
 */
export function registerElementTheme(theme: MeyElementTheme): MeyElementTheme {
  const existing = extras.get(theme.element);
  if (!existing) {
    extras.set(theme.element, theme);
    return theme;
  }
  const merged: MeyElementTheme = {
    ...existing,
    ...theme,
    tokens: { ...existing.tokens, ...theme.tokens },
    extras: { ...existing.extras, ...theme.extras },
    nav: { ...existing.nav, ...theme.nav },
    components: { ...existing.components, ...theme.components },
  };
  extras.set(theme.element, merged);
  return merged;
}

export function getElementTheme(element: string): MeyElementTheme {
  return (
    extras.get(element) ??
    (ELEMENT_THEMES as Record<string, MeyElementTheme>)[element] ??
    (element === WAY_THEME.element ? WAY_THEME : undefined) ??
    genericTheme(element)
  );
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
