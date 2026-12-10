import type { CSSProperties } from "react";
import { MEY_WORDMARK_FONTS, meyWordmarkAccent } from "../wordmark/vars";

/**
 * Title vars — an alias over the shared wordmark/vars implementation (the
 * lockup dedupe). The font table is the wordmark superset; only the CSS
 * custom-property names differ (`--mey-title-*` vs `--mey-wordmark-*`).
 */
export const MEY_TITLE_FONTS = MEY_WORDMARK_FONTS;

export type MeyTitleFont = keyof typeof MEY_TITLE_FONTS;

export const MEY_TITLE_FONT_KEYS = Object.keys(MEY_TITLE_FONTS) as MeyTitleFont[];

/** The element theme's accent, if it has one — the mark color when present. */
export const meyTitleAccent = meyWordmarkAccent;

/**
 * Inline title vars: the mark color and mark font. The accent always wins
 * when the element has one; `color` applies only where there is no accent.
 */
export function meyTitleVars({
  accent,
  color,
  font,
}: {
  accent?: string;
  color?: string;
  font?: MeyTitleFont;
}): CSSProperties {
  const vars: Record<string, string> = {};
  if (accent) vars["--mey-title-accent"] = accent;
  else if (color) vars["--mey-title-accent"] = color;
  if (font && MEY_TITLE_FONTS[font]) vars["--mey-title-mark-font"] = MEY_TITLE_FONTS[font];
  return vars as CSSProperties;
}
