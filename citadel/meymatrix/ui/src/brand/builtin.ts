import type { CSSProperties } from "react";
import type { MeyCoreElement, MeyElement } from "../elements";
import { themedTokens } from "./tokens";
import type { MeyElementTheme } from "./types";
import { MeyFireButton } from "../components/fire/MeyFireButton";
import { MeyFireCard } from "../components/fire/MeyFireCard";
import { MeySunButton } from "../components/sun/MeySunButton";
import { MeySunCard } from "../components/sun/MeySunCard";
import { MeySunTitle } from "../components/sun/MeySunTitle";

/**
 * Built-in element themes. Twelve entries, one per element.
 *
 * Shape: canonical `tokens` + optional `tokensAlt` for dual elements.
 * Single-mode elements (fire, sun) carry ONE set — no dead objects, no
 * mode branching. Only fire and sun carry component overrides yet; the
 * other ten resolve every Mey* to the generic fallback.
 *
 * An entry is PURE DATA plus component references — no registry calls at
 * top level (cycle-safe: overrides only call registry fns at render time).
 *
 * Graph rule (tree-shaking): this module's exports are consumed by
 * registry.ts, and component modules import from ../brand — so every theme
 * and override is reachable via used exports. Never register from a
 * side-effect-only import; it gets shaken away.
 */

const GENERIC_FONTS = {
  "--font-heading": "'Inter', system-ui, sans-serif",
  "--font-body": "'Inter', system-ui, sans-serif",
} as CSSProperties;

function generic(element: MeyCoreElement, label: string, accent: string, primaryForeground: string): MeyElementTheme {
  const tokens = themedTokens(accent, primaryForeground);
  return {
    element,
    label,
    modes: ["dark", "light"],
    tokens: tokens.dark,
    tokensAlt: tokens.light,
    extras: { "--color-accent": accent, ...GENERIC_FONTS } as CSSProperties,
    nav: { background: "rgba(10, 10, 10, 0.92)", font: "system-ui, sans-serif" },
  };
}

const FIRE_FONTS = {
  "--font-heading": '"Rajdhani"',
  "--font-body": '"Rajdhani"',
  "--font-logo": '"Rajdhani"',
} as CSSProperties;

const SUN_FONTS = {
  "--font-heading": '"Oswald"',
  "--font-body": '"Oswald"',
} as CSSProperties;

const FRIEZE_FONT = {
  "--font-frieze": '"Noto Sans Egyptian Hieroglyphs"',
} as CSSProperties;

/** Cult nav frieze feed — 240-glyph run, quoted for `content:`. Shared
 * alphabet with the background runes; looped far past any viewport,
 * clipped by overflow. */
const FRIEZE_SEQ = ["𓂀", "𓆣", "𓅓", "𓇳", "𓊵", "𓆙", "𓆄", "☥", "△", "◉"];
const FRIEZE_RUN = `"${Array.from({ length: 240 }, (_, i) => FRIEZE_SEQ[i % FRIEZE_SEQ.length]).join(" ")}"`;

/** Cult's dark token layer (`meycult/core` voice). */
const FIRE_TOKENS = {
  ...themedTokens("#FFE600", "#141003").dark,
  "--background": "#141003",
  "--foreground": "#FFF9DB",
  "--card": "#171402",
  "--card-foreground": "#FFF9DB",
  "--popover": "#171402",
  "--popover-foreground": "#FFF9DB",
  "--secondary": "#3a2f00",
  "--secondary-foreground": "#FFF9DB",
  "--muted": "#241d04",
  "--muted-foreground": "rgba(255, 249, 219, 0.55)",
  "--accent": "#3a2f00",
  "--accent-foreground": "#FFF9DB",
  "--border": "rgba(255, 230, 0, 0.18)",
  "--input": "rgba(255, 230, 0, 0.25)",
} as CSSProperties;

/** Porcelain light token layer (MeyGod voice). Sun's ONLY set. */
const SUN_TOKENS = {
  ...themedTokens("#ff0606", "#ffffff").light,
  "--background": "#faf8f6",
  "--foreground": "#1a0b0b",
  "--card": "#ffffff",
  "--card-foreground": "#1a0b0b",
  "--popover": "#ffffff",
  "--popover-foreground": "#1a0b0b",
  "--secondary": "#f3edea",
  "--secondary-foreground": "#1a0b0b",
  "--muted": "#f3edea",
  "--muted-foreground": "#6f5a58",
  "--accent": "#f3edea",
  "--accent-foreground": "#1a0b0b",
  "--border": "#e8d5d0",
  "--input": "#e8d5d0",
  "--ring": "#ff0606",
} as CSSProperties;

export const ELEMENT_THEMES: Record<MeyCoreElement, MeyElementTheme> = {
  fire: {
    element: "fire",
    label: "Fire",
    modes: ["dark"],
    tokens: FIRE_TOKENS,
    extras: {
      "--color-accent": "#FFE600",
      "--color-accent2": "#FFF7A1",
      "--color-premium": "#9C7500",
      "--color-premium-hi": "#FFB000",
      "--color-danger": "#e04a4a",
      ...FIRE_FONTS,
        ...FRIEZE_FONT,
        "--mey-frieze": FRIEZE_RUN,
      } as CSSProperties,
      nav: {
        background: "linear-gradient(180deg, rgba(42, 32, 3, 0.78) 0%, rgba(23, 20, 2, 0.78) 100%)",
        font: '"Rajdhani"',
      },
      components: { MeyButton: MeyFireButton, MeyCard: MeyFireCard },
    },
  earth: generic("earth", "Earth", "#cc00ff", "#fafafa"),
  water: generic("water", "Water", "#0066ff", "#fafafa"),
  air: generic("air", "Air", "#22e06a", "#0a0a0a"),
  sun: {
    element: "sun",
    label: "Sun",
    modes: ["light"],
    tokens: SUN_TOKENS,
      extras: {
        "--color-accent": "#ff0606",
        "--color-accent2": "#ff3939",
        ...SUN_FONTS,
      } as CSSProperties,
      nav: {
        background: "rgba(255, 255, 255, 0.92)",
        font: '"Oswald"',
      },
      components: { MeyButton: MeySunButton, MeyCard: MeySunCard, MeyTitle: MeySunTitle },
    },
  abyss: generic("abyss", "Abyss", "#ff0066", "#fafafa"),
  sky: generic("sky", "Sky", "#44ffff", "#0a0a0a"),
  shadow: generic("shadow", "Shadow", "#ff6600", "#141003"),
  cross: generic("cross", "Cross", "#00a86b", "#fafafa"),
  lightning: generic("lightning", "Lightning", "#f9c440", "#0a0a0a"),
  tree: generic("tree", "Tree", "#c08400", "#fafafa"),
  wheel: generic("wheel", "Wheel", "#6c004b", "#fafafa"),
};

/** Neutral fallback for unknown element strings — never throws, never guesses. */
export function genericTheme(element: string): MeyElementTheme {
  const tokens = themedTokens("#737373", "#fafafa");
  return {
    element: element as MeyElement,
    label: element,
    modes: ["dark", "light"],
    tokens: tokens.dark,
    tokensAlt: tokens.light,
    extras: { "--color-accent": "#737373", ...GENERIC_FONTS } as CSSProperties,
    nav: { background: "rgba(10, 10, 10, 0.92)", font: "system-ui, sans-serif" },
  };
}
