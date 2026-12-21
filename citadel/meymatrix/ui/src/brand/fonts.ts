import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";

/**
 * The Mey element font system.
 *
 * One catalog of named faces, one per-element map of roles → face, and the
 * lookups that turn them into CSS. The element IS the brand, so an element's
 * fonts live with its theme: every element picks its own label/heading/logo
 * faces — never one global font. Apps load the actual faces (via next/font or
 * `@meymatrix/font`); this module only names stacks and resolves them.
 */

export interface MeyFontFace {
  /** Human label (customize UI, docs). */
  label: string;
  /** CSS font-family stack. */
  stack: string;
}

/** Every face in the Mey voice, keyed. Stacks mirror `@meymatrix/font`. */
export const MEY_FONTS = {
  inter: { label: "Inter", stack: '"Inter", system-ui, sans-serif' },
  rajdhani: { label: "Rajdhani", stack: '"Rajdhani", system-ui, sans-serif' },
  oswald: { label: "Oswald", stack: '"Oswald", system-ui, sans-serif' },
  chakra: { label: "Chakra Petch", stack: '"Chakra Petch", system-ui, sans-serif' },
  space: { label: "Space Grotesk", stack: '"Space Grotesk", system-ui, sans-serif' },
  anton: { label: "Anton", stack: '"Anton", system-ui, sans-serif' },
  maname: { label: "Maname", stack: '"Maname", Georgia, serif' },
  newrocker: { label: "New Rocker", stack: '"New Rocker", "Chakra Petch", sans-serif' },
  ruthless: { label: "Ruthless Wreckin", stack: '"Ruthless Wreckin", "Chakra Petch", sans-serif' },
  mysoul: { label: "My Soul", stack: '"My Soul", "Chakra Petch", cursive' },
  asimovian: { label: "Asimovian", stack: '"Asimovian", "My Soul", "Chakra Petch", cursive' },
  egyptian: { label: "Egyptian Hieroglyphs", stack: '"Noto Sans Egyptian Hieroglyphs", serif' },
  mono: { label: "JetBrains Mono", stack: '"JetBrains Mono", ui-monospace, monospace' },
  unbounded: { label: "Unbounded", stack: '"Unbounded", system-ui, sans-serif' },
  ibmplexmono: { label: "IBM Plex Mono", stack: '"IBM Plex Mono", ui-monospace, monospace' },
} as const satisfies Record<string, MeyFontFace>;

export type MeyFontKey = keyof typeof MEY_FONTS;

export const MEY_FONT_KEYS = Object.keys(MEY_FONTS) as MeyFontKey[];

export function isMeyFont(value: unknown): value is MeyFontKey {
  return typeof value === "string" && value in MEY_FONTS;
}

/** The stack for a named face (falls back to the body face, then system). */
export function meyFontStack(key: MeyFontKey | undefined): string {
  return (key && MEY_FONTS[key]?.stack) || MEY_FONTS.inter.stack;
}

/** The roles an element may voice. Each maps to one `--font-*` var. */
export type MeyFontRole = "heading" | "body" | "logo" | "hero" | "label" | "cult" | "mono" | "frieze";

/** Role → the CSS custom property the rest of the library reads. */
export const MEY_FONT_ROLE_VAR: Record<MeyFontRole, string> = {
  heading: "--font-heading",
  body: "--font-body",
  logo: "--font-logo",
  hero: "--font-hero",
  label: "--font-label",
  cult: "--font-cult",
  mono: "--font-mono",
  frieze: "--font-frieze",
};

export type MeyElementFonts = Partial<Record<MeyFontRole, MeyFontKey>>;

/** Neutral element defaults — heading/body Inter, logo/label Chakra Petch. */
const GENERIC_FONTS: MeyElementFonts = {
  heading: "inter",
  body: "inter",
  logo: "chakra",
  label: "chakra",
};

/** Per-element role → face. The element's own voice. */
export const ELEMENT_FONTS: Record<string, MeyElementFonts> = {
  fire: { heading: "rajdhani", body: "rajdhani", logo: "chakra", label: "rajdhani", cult: "newrocker", frieze: "egyptian", mono: "mono" },
  earth: { heading: "rajdhani", body: "space", label: "chakra", logo: "chakra", hero: "rajdhani", mono: "ibmplexmono" },
  water: { heading: "unbounded", label: "ibmplexmono", logo: "chakra", mono: "ibmplexmono" },
  air: { body: "inter", label: "mono", logo: "chakra", mono: "mono" },
  sun: { heading: "oswald", body: "oswald", logo: "chakra", label: "oswald", cult: "newrocker" },
  abyss: { heading: "space", body: "space", label: "mono", logo: "chakra", mono: "mono" },
  sky: { heading: "oswald", body: "inter", label: "ibmplexmono", logo: "chakra", mono: "mono" },
  shadow: { heading: "chakra", body: "inter", label: "mono", logo: "chakra", hero: "chakra", mono: "mono" },
  cross: { heading: "oswald", body: "inter", label: "mono", logo: "chakra", hero: "oswald", mono: "mono" },
  // Lightning's Bricolage / Figtree / mono faces are host-loaded
  // (`--font-load-*`), so the theme's `extras` carry its role vars and win
  // over this generic map. See `brand/builtin.ts` LIGHTNING_FONTS.
  lightning: { heading: "oswald", body: "inter", label: "mono", logo: "chakra", hero: "oswald", mono: "mono" },
  tree: { heading: "space", body: "inter", label: "ibmplexmono", logo: "chakra", mono: "mono" },
  wheel: { heading: "oswald", body: "inter", label: "mono", logo: "chakra", mono: "mono" },
  way: { heading: "oswald", body: "space", logo: "chakra", label: "chakra" },
  exchange: GENERIC_FONTS,
};

/** An element's font map. Unknown / wordmark-only elements resolve generic. */
export function getElementFonts(element: MeyElement | string): MeyElementFonts {
  return (ELEMENT_FONTS as Record<string, MeyElementFonts>)[element] ?? GENERIC_FONTS;
}

/** The stack for one role of an element (falls back to its body, then Inter). */
export function getElementFont(element: MeyElement | string, role: MeyFontRole): string {
  const fonts = getElementFonts(element);
  return meyFontStack(fonts[role] ?? fonts.body);
}

/** An element's fonts as `--font-*` custom properties. */
export function elementFontVars(element: MeyElement | string): CSSProperties {
  const fonts = getElementFonts(element);
  const vars: Record<string, string> = {};
  for (const [role, key] of Object.entries(fonts) as [MeyFontRole, MeyFontKey][]) {
    vars[MEY_FONT_ROLE_VAR[role]] = MEY_FONTS[key].stack;
  }
  return vars as CSSProperties;
}
