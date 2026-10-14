import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import { getElementTheme } from "../brand/registry";

/**
 * Fonts selectable for a title's SECOND part (the mark). The `Mey` prefix is
 * always Chakra Petch — never tunable. Stacks mirror `@meymatrix/font`.
 */
export const MEY_TITLE_FONTS = {
  space: '"Space Grotesk", system-ui, sans-serif',
  oswald: '"Oswald", system-ui, sans-serif',
  ruthless: '"Ruthless Wreckin", "Chakra Petch", sans-serif',
  chakra: '"Chakra Petch", system-ui, sans-serif',
  rajdhani: '"Rajdhani", system-ui, sans-serif',
} as const;

export type MeyTitleFont = keyof typeof MEY_TITLE_FONTS;

export const MEY_TITLE_FONT_KEYS = Object.keys(MEY_TITLE_FONTS) as MeyTitleFont[];

/** The element theme's accent, if it has one — the mark color when present.
 * Title-only elements (e.g. `way`) carry no accent, so their mark color is
 * open to tuning instead. */
export function meyTitleAccent(element: MeyElement): string | undefined {
  const extras = getElementTheme(element).extras as Record<string, string> | undefined;
  return extras?.["--color-accent"];
}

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
