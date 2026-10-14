/**
 * Mey font registry — the canonical catalog of every loadable font.
 *
 * The registry is the *catalog*: apps load a subset of these faces (via
 * next/font) under the matching `cssVar`, and the customize UI picks from the
 * catalog. A face that is offered by a preset but not loaded simply falls back
 * to the role variable, so loading is always safe.
 *
 * `--font-load-*` vars are the only load contract; the role vars
 * (`--font-heading` etc.) are wired from them by the shell / customize engine.
 */
import type { MeyFontRole } from "../brands";

export interface MeyFontFace {
  /** Stable key (used in preset/config data). */
  key: string;
  /** Human label for the picker. */
  label: string;
  /** The CSS variable the host app loads this face under. */
  cssVar: string;
  /** Roles this face is a sensible choice for (informational). */
  roles?: MeyFontRole[];
}

export const MEY_FONT_REGISTRY: MeyFontFace[] = [
  { key: "oswald", label: "Oswald", cssVar: "var(--font-load-oswald)", roles: ["heading", "hero"] },
  { key: "anton", label: "Anton", cssVar: "var(--font-load-anton)", roles: ["heading", "hero"] },
  { key: "archivo", label: "Archivo Black", cssVar: "var(--font-load-archivo)", roles: ["heading", "hero"] },
  { key: "alfa", label: "Alfa Slab", cssVar: "var(--font-load-alfa)", roles: ["heading", "hero"] },
  { key: "bebas", label: "Bebas Neue", cssVar: "var(--font-load-bebas)", roles: ["heading", "hero"] },
  { key: "russo", label: "Russo One", cssVar: "var(--font-load-russo)", roles: ["heading", "logo"] },
  { key: "unbounded", label: "Unbounded", cssVar: "var(--font-load-unbounded)", roles: ["heading", "logo"] },
  { key: "bricolage", label: "Bricolage", cssVar: "var(--font-load-bricolage)", roles: ["heading", "body"] },
  { key: "fraunces", label: "Fraunces", cssVar: "var(--font-load-fraunces)", roles: ["heading", "hero"] },
  { key: "chakra", label: "Chakra Petch", cssVar: "var(--font-load-chakra)", roles: ["logo", "heading"] },
  { key: "orbitron", label: "Orbitron", cssVar: "var(--font-load-orbitron)", roles: ["heading", "logo"] },
  { key: "michroma", label: "Michroma", cssVar: "var(--font-load-michroma)", roles: ["logo", "heading"] },
  { key: "syncopate", label: "Syncopate", cssVar: "var(--font-load-syncopate)", roles: ["heading", "logo"] },
  { key: "manrope", label: "Manrope", cssVar: "var(--font-load-manrope)", roles: ["body"] },
  { key: "inter", label: "Inter", cssVar: "var(--font-load-inter)", roles: ["body"] },
  { key: "figtree", label: "Figtree", cssVar: "var(--font-load-figtree)", roles: ["body"] },
  { key: "outfit", label: "Outfit", cssVar: "var(--font-load-outfit)", roles: ["body", "heading"] },
  { key: "exo2", label: "Exo 2", cssVar: "var(--font-load-exo2)", roles: ["body"] },
  { key: "ibmplex", label: "IBM Plex Mono", cssVar: "var(--font-load-ibmplex)", roles: ["mono"] },
];

/** Look up a font face by key. */
export function meyFont(key: string): MeyFontFace | undefined {
  return MEY_FONT_REGISTRY.find((f) => f.key === key);
}

/** Faces suitable for a given role (built-ins first, catalog order). */
export function meyFontsForRole(role: MeyFontRole): MeyFontFace[] {
  return MEY_FONT_REGISTRY.filter((f) => f.roles?.includes(role));
}
