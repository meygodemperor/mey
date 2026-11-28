import type { CSSProperties } from "react";
import type { MeyCoreElement, MeyElement } from "../elements";
import { themedTokens } from "./tokens";
import type { MeyElementTheme } from "./types";
import { MeyAgencyButton } from "../components/agency/MeyAgencyButton";
import { MeyAgencyCard } from "../components/agency/MeyAgencyCard";
import { MeyAgencyNav } from "../components/agency/MeyAgencyNav";
import { MeyAgencyWordmark } from "../components/agency/MeyAgencyWordmark";
import MeyAgencyBackground from "../components/agency/MeyAgencyBackground";
import { MeyAvatarButton } from "../components/avatar/MeyAvatarButton";
import { MeyAvatarTabs } from "../components/avatar/MeyAvatarTabs";
import { MeyAvatarInput } from "../components/avatar/MeyAvatarInput";
import { MeyAvatarSelect } from "../components/avatar/MeyAvatarSelect";
import { MeyAvatarLabel } from "../components/avatar/MeyAvatarLabel";
import { MeyAvatarTextarea } from "../components/avatar/MeyAvatarTextarea";
import { MeyAvatarActionButton } from "../components/avatar/MeyAvatarActionButton";
import { MeyAvatarCard } from "../components/avatar/MeyAvatarCard";
import { MeyAvatarEyePicker } from "../components/avatar/MeyAvatarEyePicker";
import { MeyAvatarDatePicker } from "../components/avatar/MeyAvatarDatePicker";
import { MeyAvatarCalendarPicker } from "../components/avatar/MeyAvatarCalendarPicker";
import { MeyAvatarWordmark } from "../components/avatar/MeyAvatarWordmark";
import MeyAvatarBackground from "../components/avatar/MeyAvatarBackground";
import { MeyStyleDivider } from "../components/style/MeyStyleDivider";
import { MeyLightningButton } from "../components/lightning/MeyLightningButton";
import { MeyLightningCard } from "../components/lightning/MeyLightningCard";
import { MeyLightningNav } from "../components/lightning/MeyLightningNav";
import { MeyLightningWordmark } from "../components/lightning/MeyLightningWordmark";
import MeyLightningBackground from "../components/lightning/MeyLightningBackground";
import { MeyLightningDivider } from "../components/lightning/MeyLightningDivider";

/**
 * Built-in element themes, one per element.
 *
 * Shape: canonical `tokens` + optional `tokensAlt` for dual elements.
 * Single-mode elements (fire, sun, style) carry ONE set — no dead
 * objects, no mode branching. Fire, sun, style and lightning carry
 * component overrides; every other element resolves each Mey* to the generic
 * fallback.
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

const AGENCY_FONTS = {
  "--font-heading": '"Rajdhani"',
  "--font-body": '"Rajdhani"',
  "--font-logo": '"Rajdhani"',
} as CSSProperties;

const AVATAR_FONTS = {
  "--font-heading": '"Oswald"',
  "--font-body": '"Oswald"',
} as CSSProperties;

const FRIEZE_FONT = {
  "--font-frieze": '"Noto Sans Egyptian Hieroglyphs"',
} as CSSProperties;

/** Fire nav frieze feed — 240-glyph run, quoted for `content:`. Shared
 * alphabet with the background runes; looped far past any viewport,
 * clipped by overflow. */
const FRIEZE_SEQ = ["𓂀", "𓆣", "𓅓", "𓇳", "𓊵", "𓆙", "𓆄", "☥", "△", "◉"];
const FRIEZE_RUN = `"${Array.from({ length: 240 }, (_, i) => FRIEZE_SEQ[i % FRIEZE_SEQ.length]).join(" ")}"`;

/** Fire's dark token layer (MeyAgency voice) — red signal on near-black. */
const AGENCY_TOKENS = {
  ...themedTokens("#ffe600", "#0e0a03").dark,
  "--background": "#0d0505",
  "--foreground": "#ffecec",
  "--card": "#1a0b0b",
  "--card-foreground": "#ffecec",
  "--popover": "#1a0b0b",
  "--popover-foreground": "#ffecec",
  "--secondary": "#2a1414",
  "--secondary-foreground": "#ffecec",
  "--muted": "#241010",
  "--muted-foreground": "rgba(255, 236, 236, 0.55)",
  "--accent": "#2a1414",
  "--accent-foreground": "#ffecec",
  "--border": "rgba(255, 230, 0, 0.18)",
  "--input": "rgba(255, 230, 0, 0.25)",
  "--ring": "#ffe600",
} as CSSProperties;

/** Porcelain light token layer (sun / MeyAvatar voice). Sun's ONLY set. */
const AVATAR_TOKENS = {
  ...themedTokens("#ff4400", "#ffffff").light,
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
  "--ring": "#ff4400",
} as CSSProperties;

/** KlipperKiller dark token layer — superhero stylist voice (purple / red / gold). */
const STYLE_TOKENS = {
  ...themedTokens("#6610f2", "#ffffff").dark,
  "--background": "#0A0513",
  "--foreground": "#F4EFFF",
  "--card": "#170D2B",
  "--card-foreground": "#F4EFFF",
  "--popover": "#170D2B",
  "--popover-foreground": "#F4EFFF",
  "--secondary": "#1E1236",
  "--secondary-foreground": "#F4EFFF",
  "--muted": "#1E1236",
  "--muted-foreground": "#B7A7DB",
  "--accent": "#271845",
  "--accent-foreground": "#F4EFFF",
  "--destructive": "#FF2D4B",
  "--border": "#34215A",
  "--input": "#4B3184",
  "--ring": "#6610f2",
} as CSSProperties;

const STYLE_FONTS = {
  "--font-heading": "'Anton'",
  "--font-body": "'Inter'",
  "--font-logo": "'Chakra Petch'",
  "--font-hero": "'Anton'",
  "--font-killer": "'Maname'",
} as CSSProperties;

/**
 * Lightning tokens — the MeyPower paper page. `tokens` is canonical (light);
 * `tokensAlt` is the ink page. Colour is accent-only: the extras carry
 * `--color-accent` and nothing else, so every wash derives from it.
 */
const LIGHTNING_PAPER_TOKENS = {
  ...themedTokens("#F9C440", "#0A0A0A").light,
  "--background": "#F6F3EA",
  "--foreground": "#0A0A0A",
  "--card": "#FFFFFF",
  "--card-foreground": "#0A0A0A",
  "--popover": "#FFFFFF",
  "--popover-foreground": "#0A0A0A",
  "--primary": "#F9C440",
  "--primary-foreground": "#0A0A0A",
  "--secondary": "#EFE9D8",
  "--secondary-foreground": "#0A0A0A",
  "--muted": "#EFE9D8",
  "--muted-foreground": "#6B6656",
  "--accent": "#FFE9A3",
  "--accent-foreground": "#0A0A0A",
  "--destructive": "#C62828",
  "--destructive-foreground": "#FFFFFF",
  "--border": "#0A0A0A",
  "--input": "#0A0A0A",
  "--ring": "#0A0A0A",
  "--radius": "0.75rem",
} as CSSProperties;

const LIGHTNING_INK_TOKENS = {
  ...themedTokens("#F9C440", "#0A0A0A").dark,
  "--background": "#0A0A0A",
  "--foreground": "#F6F3EA",
  "--card": "#141414",
  "--card-foreground": "#F6F3EA",
  "--popover": "#141414",
  "--popover-foreground": "#F6F3EA",
  "--primary": "#F9C440",
  "--primary-foreground": "#0A0A0A",
  "--secondary": "#262626",
  "--secondary-foreground": "#F6F3EA",
  "--muted": "#262626",
  "--muted-foreground": "#A3A3A3",
  "--accent": "#262626",
  "--accent-foreground": "#F6F3EA",
  "--destructive": "#C62828",
  "--destructive-foreground": "#FFFFFF",
  "--border": "rgba(255, 255, 255, 0.12)",
  "--input": "rgba(255, 255, 255, 0.18)",
  "--ring": "#F9C440",
  "--radius": "0.75rem",
} as CSSProperties;

/** Host-loaded faces first (`--font-load-*` from next/font), literal fallbacks
 * second so the theme still names its voice outside the MeyPower app. */
const LIGHTNING_FONTS = {
  "--font-heading": 'var(--font-load-bricolage, "Bricolage Grotesque"), system-ui, sans-serif',
  "--font-body": 'var(--font-load-figtree, "Figtree"), system-ui, sans-serif',
  "--font-logo": 'var(--font-load-bricolage, "Bricolage Grotesque"), system-ui, sans-serif',
  "--font-hero": 'var(--font-load-bricolage, "Bricolage Grotesque"), system-ui, sans-serif',
  "--font-label": 'var(--font-load-mono, "IBM Plex Mono"), ui-monospace, monospace',
  "--font-mono": 'var(--font-load-mono, "IBM Plex Mono"), ui-monospace, monospace',
  /* The `Mey` prefix never changes face: Chakra Petch, host-loaded. */
  "--mey-wordmark-logo": 'var(--font-load-chakra, "Chakra Petch"), system-ui, sans-serif',
} as CSSProperties;

export const ELEMENT_THEMES: Record<MeyCoreElement, MeyElementTheme> = {
  fire: {
    element: "fire",
    label: "Fire",
    modes: ["dark"],
    tokens: AGENCY_TOKENS,
    extras: {
      "--color-accent": "#ffe600",
      "--color-accent2": "#fff7a1",
      "--color-premium": "#7a5200",
      "--color-premium-hi": "#c08400",
      "--color-danger": "#e04a4a",
      ...AGENCY_FONTS,
      ...FRIEZE_FONT,
      "--mey-frieze": FRIEZE_RUN,
    } as CSSProperties,
    nav: {
      background: "linear-gradient(180deg, rgba(26, 11, 11, 0.78) 0%, rgba(13, 5, 5, 0.78) 100%)",
      font: '"Rajdhani"',
    },
    components: {
      MeyButton: MeyAgencyButton,
      MeyCard: MeyAgencyCard,
      MeyAxialNav: MeyAgencyNav,
      MeyWordmark: MeyAgencyWordmark,
      MeyBackground: MeyAgencyBackground,
    },
  },
  earth: generic("earth", "Earth", "#cc00ff", "#fafafa"),
  water: generic("water", "Water", "#0066ff", "#fafafa"),
  air: generic("air", "Air", "#22e06a", "#0a0a0a"),
  sun: {
    element: "sun",
    label: "Sun",
    modes: ["light"],
    tokens: AVATAR_TOKENS,
    extras: {
      "--color-accent": "#ff4400",
      "--color-accent2": "#ff7a1a",
      ...AVATAR_FONTS,
    } as CSSProperties,
    nav: {
      background: "rgba(255, 255, 255, 0.92)",
      font: '"Oswald"',
    },
    components: {
      MeyButton: MeyAvatarButton,
      MeyActionButton: MeyAvatarActionButton,
      MeyCard: MeyAvatarCard,
      MeyEyePicker: MeyAvatarEyePicker,
      MeyDatePicker: MeyAvatarDatePicker,
      MeyCalendarPicker: MeyAvatarCalendarPicker,
      MeyTabs: MeyAvatarTabs,
      MeyInput: MeyAvatarInput,
      MeySelect: MeyAvatarSelect,
      MeyLabel: MeyAvatarLabel,
      MeyTextarea: MeyAvatarTextarea,
      MeyWordmark: MeyAvatarWordmark,
      MeyBackground: MeyAvatarBackground,
    },
  },
  abyss: generic("abyss", "Abyss", "#ff0066", "#fafafa"),
  sky: generic("sky", "Sky", "#44ffff", "#0a0a0a"),
  shadow: generic("shadow", "Shadow", "#990000", "#fafafa"),
  cross: generic("cross", "Cross", "#ff0606", "#0a0a0a"),
  lightning: {
    element: "lightning",
    label: "Lightning",
    modes: ["light", "dark"],
    tokens: LIGHTNING_PAPER_TOKENS,
    tokensAlt: LIGHTNING_INK_TOKENS,
    extras: {
      "--color-accent": "#F9C440",
      ...LIGHTNING_FONTS,
    } as CSSProperties,
    nav: {
      background: "#0A0A0A",
      font: 'var(--font-load-mono, "IBM Plex Mono"), ui-monospace, monospace',
    },
    components: {
      MeyButton: MeyLightningButton,
      MeyCard: MeyLightningCard,
      MeyNav: MeyLightningNav,
      MeyWordmark: MeyLightningWordmark,
      MeyBackground: MeyLightningBackground,
      MeyDivider: MeyLightningDivider,
    },
  },
  tree: generic("tree", "Tree", "#00a86b", "#fafafa"),
  wheel: generic("wheel", "Wheel", "#6c004b", "#fafafa"),
  style: {
    element: "style",
    label: "Style",
    modes: ["dark"],
    tokens: STYLE_TOKENS,
    extras: {
      "--color-accent": "#6610f2",
      "--color-accent2": "#FF2D4B",
      "--color-premium": "#FFC300",
      "--color-premium-hi": "#FFD859",
      ...STYLE_FONTS,
    } as CSSProperties,
    nav: {
      background: "rgba(10, 5, 19, 0.92)",
      font: "'Anton'",
    },
    components: { MeyDivider: MeyStyleDivider },
  },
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
