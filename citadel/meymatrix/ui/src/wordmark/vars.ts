import type { CSSProperties } from "react";
import { elementMeta, type MeyElement } from "../elements";

/**
 * Fonts selectable for a title's SECOND part (the mark). The `Mey` prefix is
 * always Chakra Petch — never tunable. Stacks mirror `@meymatrix/font`.
 */
export const MEY_WORDMARK_FONTS = {
  space: '"Space Grotesk", system-ui, sans-serif',
  oswald: '"Oswald", system-ui, sans-serif',
  ruthless: '"Ruthless Wreckin", "Chakra Petch", sans-serif',
  mysoul: '"My Soul", "Chakra Petch", cursive',
  asimovian: '"Asimovian", "My Soul", "Chakra Petch", cursive',
  marker: '"Permanent Marker", "Asimovian", "Chakra Petch", cursive',
  chakra: '"Chakra Petch", system-ui, sans-serif',
  rajdhani: '"Rajdhani", system-ui, sans-serif',
} as const;

export type MeyWordmarkFont = keyof typeof MEY_WORDMARK_FONTS;

export const MEY_WORDMARK_FONT_KEYS = Object.keys(MEY_WORDMARK_FONTS) as MeyWordmarkFont[];

/** Canonical enterprise suffix per gateway element — the wordmark's default
 * mark. Element theme labels are pack names (Aperture, Depot, Cloister…),
 * never companies, so the generic lockup reads its mark from here. */
export const MEY_ENTERPRISE_WORDMARK_LABELS: Partial<Record<MeyElement, string>> = {
  earth: "Foundry",
  air: "Citadel",
  sky: "Paradise",
  abyss: "Vanguard",
  cross: "Saviour",
  shadow: "Matrix",
  tree: "Galaxy",
  wheel: "Singularity",
  exchange: "Bit",
};

/** The element's canonical accent (the elements-table geometry accent) —
 * the wordmark/title voice contract, always matching the eye itself.
 * Theme extras accents are pack register colours (shadow rides the
 * terminal pack's blue on surfaces) and must never repaint the mark. */
export function meyWordmarkAccent(element: MeyElement): string {
  return elementMeta(element).accent;
}

/**
 * Inline title vars: the mark color and mark font. The accent always wins
 * when the element has one; `color` applies only where there is no accent.
 */
export function meyWordmarkVars({
  accent,
  color,
  font,
}: {
  accent?: string;
  color?: string;
  font?: MeyWordmarkFont;
}): CSSProperties {
  const vars: Record<string, string> = {};
  if (accent) vars["--mey-wordmark-accent"] = accent;
  else if (color) vars["--mey-wordmark-accent"] = color;
  if (font && MEY_WORDMARK_FONTS[font]) vars["--mey-wordmark-mark-font"] = MEY_WORDMARK_FONTS[font];
  return vars as CSSProperties;
}
