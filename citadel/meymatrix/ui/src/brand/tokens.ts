import type { CSSProperties } from "react";

/**
 * Generic shadcn token sets. Every element theme is a full shadcn palette
 * with its accent as --primary — so the generic Mey* fallbacks (which are
 * shadcn's classes verbatim) render in element colors with zero per-element
 * code. Hex/rgba values: portable, no color-space dependency.
 */

export interface ModeTokens {
  dark: CSSProperties;
  light: CSSProperties;
}

/** Full shadcn token pair with the element accent injected as --primary. */
export function themedTokens(primary: string, primaryForeground: string): ModeTokens {
  return {
    dark: {
      "--background": "#0a0a0a",
      "--foreground": "#fafafa",
      "--card": "#141414",
      "--card-foreground": "#fafafa",
      "--popover": "#141414",
      "--popover-foreground": "#fafafa",
      "--primary": primary,
      "--primary-foreground": primaryForeground,
      "--secondary": "#262626",
      "--secondary-foreground": "#fafafa",
      "--muted": "#262626",
      "--muted-foreground": "#a3a3a3",
      "--accent": "#262626",
      "--accent-foreground": "#fafafa",
      "--destructive": "#e04a4a",
      "--destructive-foreground": "#fafafa",
      "--border": "rgba(255, 255, 255, 0.1)",
      "--input": "rgba(255, 255, 255, 0.15)",
      "--ring": "#737373",
      "--radius": "0.625rem",
    } as CSSProperties,
    light: {
      "--background": "#ffffff",
      "--foreground": "#0a0a0a",
      "--card": "#ffffff",
      "--card-foreground": "#0a0a0a",
      "--popover": "#ffffff",
      "--popover-foreground": "#0a0a0a",
      "--primary": primary,
      "--primary-foreground": primaryForeground,
      "--secondary": "#f4f4f5",
      "--secondary-foreground": "#0a0a0a",
      "--muted": "#f4f4f5",
      "--muted-foreground": "#71717a",
      "--accent": "#f4f4f5",
      "--accent-foreground": "#0a0a0a",
      "--destructive": "#dc2626",
      "--destructive-foreground": "#fafafa",
      "--border": "rgba(0, 0, 0, 0.1)",
      "--input": "rgba(0, 0, 0, 0.15)",
      "--ring": "#a1a1aa",
      "--radius": "0.625rem",
    } as CSSProperties,
  };
}
