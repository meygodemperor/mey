import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import { themedTokens } from "./tokens";
import { PACK_LEGACY_TOKENS } from "./packs.gen";
import type { MeyElementTheme } from "./types";
import { MeyAgencyCard } from "../components/agency/MeyAgencyCard";
import { MeyAgencyNav } from "../components/agency/MeyAgencyNav";
import { MeyAgencyWordmark } from "../components/agency/MeyAgencyWordmark";
import MeyAgencyBackground from "../components/agency/MeyAgencyBackground";
import { MeyAvatarEyePicker } from "../components/avatar/MeyAvatarEyePicker";
import { MeyAvatarDatePicker } from "../components/avatar/MeyAvatarDatePicker";
import { MeyAvatarCalendarPicker } from "../components/avatar/MeyAvatarCalendarPicker";
import { MeyAvatarWordmark } from "../components/avatar/MeyAvatarWordmark";
import MeyAvatarBackground from "../components/avatar/MeyAvatarBackground";
import { MeyLightningNav } from "../components/lightning/MeyLightningNav";
import { MeyLightningWordmark } from "../components/lightning/MeyLightningWordmark";
import MeyLightningBackground from "../components/lightning/MeyLightningBackground";
import { MeyLightningDivider } from "../components/lightning/MeyLightningDivider";
import { MeyWaterWordmark } from "../components/water/MeyWaterWordmark";
import { MeyWayWordmark } from "../components/way/MeyWayWordmark";
import { MeyWayTitle } from "../components/way/MeyWayTitle";

/**
 * Built-in element themes, one per element.
 *
 * Shape: canonical `tokens` + optional `tokensAlt` for dual elements.
 * Single-mode elements (fire, sun, way) carry ONE set — no dead
 * objects, no mode branching. Fire, sun, way, water and lightning carry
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

/**
 * Lightning tokens — the MeyPower paper page. `tokens` is canonical (light);
 * `tokensAlt` is the ink page. Colour is accent-only: the extras carry
 * `--color-accent` and nothing else, so every wash derives from it.
 */
const LIGHTNING_PAPER_TOKENS = {
  ...themedTokens("#F9C440", "#0A0A0A").light,
  ...PACK_LEGACY_TOKENS.paper.canonical,
  "--primary": "#f9c440",
  "--primary-foreground": "#0a0a0a",
} as CSSProperties;

const LIGHTNING_INK_TOKENS = {
  ...themedTokens("#F9C440", "#0A0A0A").dark,
  ...PACK_LEGACY_TOKENS.paper.dark,
  "--primary": "#f9c440",
  "--primary-foreground": "#0a0a0a",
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

// Partial by design: the twelve gateway themes + wordmark-only `way`;
// accent elements (style/delta/halo/…) and unknowns resolve through
// genericTheme in the registry — never throws, never guesses.
export const ELEMENT_THEMES: Partial<Record<MeyElement, MeyElementTheme>> = {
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
      MeyCard: MeyAgencyCard,
      MeyAxialNav: MeyAgencyNav,
      MeyWordmark: MeyAgencyWordmark,
      MeyBackground: MeyAgencyBackground,
    },
  },
  earth: {
    element: "earth",
    label: "Earth",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#cc00ff", "#ffffff").dark, ...PACK_LEGACY_TOKENS.earth.canonical, "--primary": "#cc00ff", "--primary-foreground": "#ffffff" } as CSSProperties,
    tokensAlt: { ...themedTokens("#cc00ff", "#241040").light, ...PACK_LEGACY_TOKENS.earth.light, "--primary": "#cc00ff", "--primary-foreground": "#241040" } as CSSProperties,
    extras: {
      "--color-accent": "#cc00ff",
      "--color-accent2": "#a855f7",
      "--mey-nav-line": "rgba(168, 85, 247, 0.35)",
      "--mey-nav-shadow": "0 12px 40px rgba(5, 0, 18, 0.55)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #2a1656 0%, #1a0e28 100%)", backgroundDark: "linear-gradient(180deg, #2a1656 0%, #1a0e28 100%)", backgroundLight: "linear-gradient(180deg, #ffffff 0%, #ece2ff 100%)", font: "\"Rajdhani\", system-ui, sans-serif" },
  },
  water: {
    element: "water",
    label: "Water",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#0066ff", "#e8eef9").dark, ...PACK_LEGACY_TOKENS.water.canonical, "--primary": "#0066ff", "--primary-foreground": "#e8eef9" } as CSSProperties,
    tokensAlt: { ...themedTokens("#0066ff", "#0a1830").light, ...PACK_LEGACY_TOKENS.water.light, "--primary": "#0066ff", "--primary-foreground": "#0a1830" } as CSSProperties,
    extras: {
      "--color-accent": "#0066ff",
      "--color-accent2": "#38bdf8",
      "--mey-nav-line": "rgba(0, 102, 255, 0.35)",
      "--mey-nav-shadow": "0 12px 40px rgba(1, 5, 17, 0.55), 0 0 32px rgba(0, 102, 255, 0.14)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, rgba(13, 33, 72, 0.94) 0%, rgba(10, 24, 48, 0.88) 100%)", backgroundDark: "linear-gradient(180deg, rgba(13, 33, 72, 0.94) 0%, rgba(10, 24, 48, 0.88) 100%)", backgroundLight: "linear-gradient(180deg, #ffffff 0%, #dcebfb 100%)", font: "\"Unbounded\", system-ui, sans-serif" },
    components: { MeyWordmark: MeyWaterWordmark },
  },
  air: {
    element: "air",
    label: "Cloister",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#22e06a", "#f0ead8").dark, ...PACK_LEGACY_TOKENS.cloister.canonical, "--primary": "#22e06a", "--primary-foreground": "#f0ead8" } as CSSProperties,
    tokensAlt: { ...themedTokens("#22e06a", "#16251c").light, ...PACK_LEGACY_TOKENS.cloister.light, "--primary": "#22e06a", "--primary-foreground": "#16251c" } as CSSProperties,
    extras: {
      "--color-accent": "#22e06a",
      "--color-accent2": "#baa382",
      "--mey-nav-line": "rgba(186, 163, 130, 0.32)",
      "--mey-nav-shadow": "0 12px 40px rgba(1, 6, 3, 0.55)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #16291e 0%, #08110d 100%)", backgroundDark: "linear-gradient(180deg, #16291e 0%, #08110d 100%)", backgroundLight: "linear-gradient(180deg, #fbf8ee 0%, #e8e0cc 100%)", font: "\"Maname\", Georgia, serif" },
  },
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
      MeyEyePicker: MeyAvatarEyePicker,
      MeyDatePicker: MeyAvatarDatePicker,
      MeyCalendarPicker: MeyAvatarCalendarPicker,
      MeyWordmark: MeyAvatarWordmark,
      MeyBackground: MeyAvatarBackground,
    },
  },
  abyss: {
    element: "abyss",
    label: "Struggle",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#ff0066", "#ffffff").dark, ...PACK_LEGACY_TOKENS.struggle.canonical, "--primary": "#ff0066", "--primary-foreground": "#ffffff" } as CSSProperties,
    tokensAlt: { ...themedTokens("#ff0066", "#ffffff").light, ...PACK_LEGACY_TOKENS.struggle.light, "--primary": "#ff0066", "--primary-foreground": "#ffffff" } as CSSProperties,
    extras: {
      "--color-accent": "#ff0066",
      "--color-accent2": "#ff8ab5",
    } as CSSProperties,
    nav: { background: "rgba(20,3,9,0.82)", backgroundDark: "rgba(20,3,9,0.82)", backgroundLight: "rgba(255,247,250,0.88)", font: "\"Space Grotesk\", system-ui, sans-serif" },
  },
  sky: {
    element: "sky",
    label: "Fortress",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#38d6e8", "#eaf4fb").dark, ...PACK_LEGACY_TOKENS.fortress.canonical, "--primary": "#38d6e8", "--primary-foreground": "#eaf4fb" } as CSSProperties,
    tokensAlt: { ...themedTokens("#38d6e8", "#12263f").light, ...PACK_LEGACY_TOKENS.fortress.light, "--primary": "#38d6e8", "--primary-foreground": "#12263f" } as CSSProperties,
    extras: {
      "--color-accent": "#38d6e8",
      "--color-accent2": "#f2b544",
      "--mey-nav-line": "rgba(56, 214, 232, 0.35)",
      "--mey-nav-shadow": "0 12px 40px rgba(2, 10, 22, 0.5)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #16304d 0%, #0e2238 100%)", backgroundDark: "linear-gradient(180deg, #16304d 0%, #0e2238 100%)", backgroundLight: "linear-gradient(180deg, #f4fafd 0%, #c9dde9 100%)", font: "\"Oswald\", sans-serif" },
  },
  // Shadow carries the terminal pack's tokens since round 11 (the
  // deprecated prompt element handed its pack over; see elements.ts).
  shadow: {
    element: "shadow",
    label: "Shadow",
    modes: ["dark", "light"],
    tokens: { ...themedTokens("#1456f7", "#ffffff").dark, ...PACK_LEGACY_TOKENS.terminal.canonical, "--primary": "#1456f7", "--primary-foreground": "#ffffff" } as CSSProperties,
    tokensAlt: { ...themedTokens("#1456f7", "#ffffff").light, ...PACK_LEGACY_TOKENS.terminal.light, "--primary": "#1456f7", "--primary-foreground": "#ffffff" } as CSSProperties,
    extras: {
      "--color-accent": "#1456f7",
      "--color-accent2": "#7aa5ff",
      "--font-heading": '"Inter", system-ui, sans-serif',
      "--font-body": '"Inter", system-ui, sans-serif',
      "--font-logo": '"Inter", system-ui, sans-serif',
      "--font-label": '"JetBrains Mono", ui-monospace, monospace',
      "--font-mono": '"JetBrains Mono", ui-monospace, monospace',
    } as CSSProperties,
    nav: {
      background: "rgba(8, 8, 8, 0.92)",
      backgroundDark: "rgba(8, 8, 8, 0.92)",
      backgroundLight: "rgba(250, 250, 250, 0.94)",
      font: '"Inter", sans-serif',
    },
  },
  cross: {
    element: "cross",
    label: "Depot",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#e5483c", "#e9eef5").dark, ...PACK_LEGACY_TOKENS.depot.canonical, "--primary": "#e5483c", "--primary-foreground": "#e9eef5" } as CSSProperties,
    tokensAlt: { ...themedTokens("#e5483c", "#1d2735").light, ...PACK_LEGACY_TOKENS.depot.light, "--primary": "#e5483c", "--primary-foreground": "#1d2735" } as CSSProperties,
    extras: {
      "--color-accent": "#e5483c",
      "--color-accent2": "#d9a441",
      "--mey-nav-line": "rgba(158, 178, 205, 0.32)",
      "--mey-nav-shadow": "0 12px 36px rgba(2, 6, 12, 0.45)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #1e2a3a 0%, #121a26 100%)", backgroundDark: "linear-gradient(180deg, #1e2a3a 0%, #121a26 100%)", backgroundLight: "linear-gradient(180deg, #fbf8f0 0%, #efe7d3 100%)", font: "\"Oswald\", system-ui, sans-serif" },
  },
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
      MeyNav: MeyLightningNav,
      MeyWordmark: MeyLightningWordmark,
      MeyBackground: MeyLightningBackground,
      MeyDivider: MeyLightningDivider,
    },
  },
  tree: {
    element: "tree",
    label: "Probe",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#00a86b", "#e9f2ea").dark, ...PACK_LEGACY_TOKENS.probe.canonical, "--primary": "#00a86b", "--primary-foreground": "#e9f2ea" } as CSSProperties,
    tokensAlt: { ...themedTokens("#00a86b", "#143324").light, ...PACK_LEGACY_TOKENS.probe.light, "--primary": "#00a86b", "--primary-foreground": "#143324" } as CSSProperties,
    extras: {
      "--color-accent": "#00a86b",
      "--color-accent2": "#c9a45c",
      "--mey-nav-line": "rgba(43, 212, 138, 0.35)",
      "--mey-nav-shadow": "0 12px 40px rgba(2, 10, 6, 0.5)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #16281f 0%, #0b1512 100%)", backgroundDark: "linear-gradient(180deg, #16281f 0%, #0b1512 100%)", backgroundLight: "linear-gradient(180deg, #f7faef 0%, #e2ebd2 100%)", font: "\"Space Grotesk\", sans-serif" },
  },
  wheel: {
    element: "wheel",
    label: "Aperture",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#6c004b", "#f5eaf2").dark, ...PACK_LEGACY_TOKENS.aperture.canonical, "--primary": "#6c004b", "--primary-foreground": "#f5eaf2" } as CSSProperties,
    tokensAlt: { ...themedTokens("#6c004b", "#2a0f22").light, ...PACK_LEGACY_TOKENS.aperture.light, "--primary": "#6c004b", "--primary-foreground": "#2a0f22" } as CSSProperties,
    extras: {
      "--color-accent": "#6c004b",
      "--color-accent2": "#2dd4bf",
      "--mey-nav-line": "rgba(232, 53, 138, 0.35)",
      "--mey-nav-shadow": "0 12px 40px rgba(5, 1, 6, 0.55)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #1e1220 0%, #140a12 100%)", backgroundDark: "linear-gradient(180deg, #1e1220 0%, #140a12 100%)", backgroundLight: "linear-gradient(180deg, #fff8fc 0%, #f3e2ee 100%)", font: "\"Oswald\", sans-serif" },
  },
  way: {
    element: "way",
    label: "Way",
    modes: ["dark", "light"],
    tokens: { ...themedTokens("#9146ef", "#ffffff").dark, ...PACK_LEGACY_TOKENS.way.canonical, "--primary": "#9146ef", "--primary-foreground": "#ffffff" } as CSSProperties,
    tokensAlt: { ...themedTokens("#9146ef", "#17101f").light, ...PACK_LEGACY_TOKENS.way.light, "--primary": "#9146ef", "--primary-foreground": "#17101f" } as CSSProperties,
    extras: {
      "--color-accent": "#9146ef",
      "--color-accent2": "#c9a4ff",
      "--color-accent-soft": "rgba(145, 70, 239, 0.16)",
      "--color-void": "#07060a",
      "--color-bone": "#f4f1ea",
      "--font-heading": 'var(--font-oswald, "Oswald"), system-ui, sans-serif',
      "--font-body": 'var(--font-space-grotesk, "Space Grotesk"), system-ui, sans-serif',
      "--font-logo": 'var(--font-chakra-petch, "Chakra Petch"), system-ui, sans-serif',
      "--font-label": 'var(--font-chakra-petch, "Chakra Petch"), ui-monospace, monospace',
      "--font-mono": 'var(--font-chakra-petch, "Chakra Petch"), ui-monospace, monospace',
      "--mey-wordmark-logo": 'var(--font-chakra-petch, "Chakra Petch"), system-ui, sans-serif',
      "--mey-wordmark-twitch": 'var(--font-space-grotesk, "Space Grotesk"), system-ui, sans-serif',
      "--mey-wordmark-oswald": 'var(--font-oswald, "Oswald"), system-ui, sans-serif',
    } as CSSProperties,
    nav: {
      background: "rgba(7, 6, 10, 0.86)",
      backgroundLight: "linear-gradient(180deg, #fffdf8 0%, #f4f1ea 100%)",
      font: 'var(--font-space-grotesk, "Space Grotesk"), system-ui, sans-serif',
    },
    components: { MeyWordmark: MeyWayWordmark, MeyTitle: MeyWayTitle },
  },
  exchange: {
    element: "exchange",
    label: "Exchange",
    modes: ["dark", "light"],
    tokens: { ...themedTokens("#d8ac24", "#1a1405").dark, "--primary": "#d8ac24", "--primary-foreground": "#1a1405" } as CSSProperties,
    tokensAlt: { ...themedTokens("#d8ac24", "#1a1405").light, "--primary": "#d8ac24", "--primary-foreground": "#1a1405" } as CSSProperties,
    extras: {
      "--color-accent": "#d8ac24",
      "--color-accent2": "#f0cd6b",
      "--mey-nav-line": "rgba(216, 172, 36, 0.35)",
      "--mey-nav-shadow": "0 12px 40px rgba(5, 4, 1, 0.55)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #221a08 0%, #120d03 100%)", backgroundDark: "linear-gradient(180deg, #221a08 0%, #120d03 100%)", backgroundLight: "linear-gradient(180deg, #fffdf4 0%, #faf3dd 100%)", font: "system-ui, sans-serif" },
  },
};

/** Compat re-export: registry.ts still imports the pre-refactor name. */
export const WAY_THEME: MeyElementTheme = ELEMENT_THEMES.way!;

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
