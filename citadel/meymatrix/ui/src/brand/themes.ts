/**
 * Theme registry — the style axis, split from element identity (plan §3.1).
 *
 * The public vocabulary is `theme` only: a theme pack carries its identity
 * internally, so callers never pass an element. This module is a
 * compatibility bridge: the five voiced packs alias onto today's
 * element-theme data, so `theme="porcelain"` renders byte-identically to
 * today's `element="sun"` while the real CSS packs land in Phase 2+3.
 *
 * Sources of truth: mey.manifest.mjs owns the list; this module owns the
 * runtime mapping and the neutral fallback.
 */
import type { MeyElement } from "../elements";
import { ELEMENT_THEMES, genericTheme } from "./builtin";
import { getElementTheme } from "./registry";
import type { MeyElementTheme, MeyMode } from "./types";
import { themes as manifestThemes } from "../../mey.manifest.mjs";

export interface MeyThemeMeta {
  id: string;
  label: string;
  /** Internal identity seed. "any" = neutral (no fixed identity). */
  identity: MeyElement | "any";
  modes: MeyMode[];
  extends: string;
  status: "stable" | "experimental";
}

export const MEY_THEMES: Record<string, MeyThemeMeta> = Object.fromEntries(
  Object.entries(manifestThemes)
    .filter(([, t]) => t.identity !== "none")
    .map(([id, t]) => [
      id,
      {
        id,
        label: t.label,
        identity: t.identity as MeyThemeMeta["identity"],
        modes: t.modes as MeyMode[],
        extends: t.extends,
        status: t.status as MeyThemeMeta["status"],
      },
    ]),
);

export function getMeyTheme(id: string): MeyThemeMeta | undefined {
  return MEY_THEMES[id];
}

export function listMeyThemes(): MeyThemeMeta[] {
  return Object.values(MEY_THEMES);
}

/** Resolve a theme id to its runtime style data (the element-theme shape).
 * Unknown ids and the neutral pack resolve to the generic grey fallback —
 * never throw. */
export function resolveThemeElementTheme(id: string): MeyElementTheme {
  const meta = MEY_THEMES[id];
  if (!meta || meta.identity === "any") return genericTheme(id);
  const element = meta.identity;
  return (ELEMENT_THEMES as Record<string, MeyElementTheme>)[element] ?? getElementTheme(element);
}

/** A theme's element identity, for components that must draw identity
 * geometry (eye, emblem, wordmark). Unknown ids → the id itself, matching
 * generic behavior. Neutral ("any") and missing ids → undefined: the caller
 * decides the fallback. */
export function themeIdentity(id: string | undefined): MeyElement | undefined {
  if (!id) return undefined;
  const meta = MEY_THEMES[id];
  if (!meta) return id as MeyElement;
  return meta.identity === "any" ? undefined : meta.identity;
}
