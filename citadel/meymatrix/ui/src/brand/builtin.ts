import type { CSSProperties } from "react";
import type { MeyCoreElement, MeyElement } from "../elements";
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
import { MeyStyleDivider } from "../components/style/MeyStyleDivider";
import { MeyLightningNav } from "../components/lightning/MeyLightningNav";
import { MeyLightningWordmark } from "../components/lightning/MeyLightningWordmark";
import MeyLightningBackground from "../components/lightning/MeyLightningBackground";
import { MeyLightningDivider } from "../components/lightning/MeyLightningDivider";
import { MeyWayWordmark } from "../components/way/MeyWayWordmark";
import { MeyWayTitle } from "../components/way/MeyWayTitle";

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
  ...PACK_LEGACY_TOKENS.signal.canonical,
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
  ...PACK_LEGACY_TOKENS.paper.canonical,
} as CSSProperties;

const LIGHTNING_INK_TOKENS = {
  ...themedTokens("#F9C440", "#0A0A0A").dark,
  ...PACK_LEGACY_TOKENS.paper.dark,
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
    tokens: { ...themedTokens("#cc00ff", "#ffffff").dark, ...PACK_LEGACY_TOKENS.earth.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#cc00ff", "#241040").light, ...PACK_LEGACY_TOKENS.earth.light } as CSSProperties,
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
    tokens: { ...themedTokens("#0066ff", "#e8eef9").dark, ...PACK_LEGACY_TOKENS.water.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#0066ff", "#0a1830").light, ...PACK_LEGACY_TOKENS.water.light } as CSSProperties,
    extras: {
      "--color-accent": "#0066ff",
      "--color-accent2": "#38bdf8",
      "--mey-nav-line": "rgba(0, 102, 255, 0.35)",
      "--mey-nav-shadow": "0 12px 40px rgba(1, 5, 17, 0.55), 0 0 32px rgba(0, 102, 255, 0.14)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, rgba(13, 33, 72, 0.94) 0%, rgba(10, 24, 48, 0.88) 100%)", backgroundDark: "linear-gradient(180deg, rgba(13, 33, 72, 0.94) 0%, rgba(10, 24, 48, 0.88) 100%)", backgroundLight: "linear-gradient(180deg, #ffffff 0%, #dcebfb 100%)", font: "\"Unbounded\", system-ui, sans-serif" },
  },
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
    tokens: { ...themedTokens("#ff0066", "#ffffff").dark, ...PACK_LEGACY_TOKENS.struggle.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#ff0066", "#ffffff").light, ...PACK_LEGACY_TOKENS.struggle.light } as CSSProperties,
    extras: {
      "--color-accent": "#ff0066",
      "--color-accent2": "#ff8ab5",
    } as CSSProperties,
    nav: { background: "rgba(20,3,9,0.82)", backgroundDark: "rgba(20,3,9,0.82)", backgroundLight: "rgba(255,247,250,0.88)", font: "\"Space Grotesk\", system-ui, sans-serif" },
  },
  sky: generic("sky", "Sky", "#44ffff", "#0a0a0a"),
  // Shadow carries the terminal pack's tokens since round 11 (the
  // deprecated prompt element handed its pack over; see elements.ts).
  shadow: {
    element: "shadow",
    label: "Shadow",
    modes: ["dark", "light"],
    tokens: { ...themedTokens("#1456f7", "#ffffff").dark, ...PACK_LEGACY_TOKENS.terminal.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#1456f7", "#ffffff").light, ...PACK_LEGACY_TOKENS.terminal.light } as CSSProperties,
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
  delta: {
    element: "delta",
    label: "Delta",
    modes: ["dark", "light"],
    tokens: { ...themedTokens("#0070f3", "#ffffff").dark, ...PACK_LEGACY_TOKENS.geist.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#0070f3", "#ffffff").light, ...PACK_LEGACY_TOKENS.geist.light } as CSSProperties,
    extras: { "--color-accent": "#0070f3", "--color-accent2": "#ffffff" } as CSSProperties,
    nav: { background: "rgba(0, 0, 0, 0.9)", font: '"Space Grotesk"' },
  },
  halo: {
    element: "halo",
    label: "Halo",
    modes: ["dark", "light"],
    tokens: { ...themedTokens("#ffa92e", "#231300").dark, ...PACK_LEGACY_TOKENS.lantern.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#ffa92e", "#ffffff").light, ...PACK_LEGACY_TOKENS.lantern.light } as CSSProperties,
    extras: {
      "--color-accent": "#ffa92e",
      "--color-accent2": "#ffd38a",
      "--font-heading": '"Oswald", system-ui, sans-serif',
      "--font-body": '"Inter", system-ui, sans-serif',
      "--font-logo": '"Chakra Petch", system-ui, sans-serif',
      "--font-label": '"JetBrains Mono", ui-monospace, monospace',
      "--font-mono": '"JetBrains Mono", ui-monospace, monospace',
    } as CSSProperties,
    nav: {
      background: "rgba(7, 17, 32, 0.9)",
      backgroundDark: "rgba(7, 17, 32, 0.9)",
      backgroundLight: "rgba(246, 239, 227, 0.92)",
      font: '"Oswald", sans-serif',
    },
  },
  ember: {
    element: "ember",
    label: "Ember",
    modes: ["dark", "light"],
    tokens: { ...themedTokens("#ff5a1f", "#200b02").dark, ...PACK_LEGACY_TOKENS.furnace.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#ff5a1f", "#ffffff").light, ...PACK_LEGACY_TOKENS.furnace.light } as CSSProperties,
    extras: {
      "--color-accent": "#ff5a1f",
      "--color-accent2": "#ffb37a",
      "--font-heading": '"Oswald", system-ui, sans-serif',
      "--font-body": '"Inter", system-ui, sans-serif',
      "--font-logo": '"Chakra Petch", system-ui, sans-serif',
      "--font-label": '"JetBrains Mono", ui-monospace, monospace',
      "--font-mono": '"JetBrains Mono", ui-monospace, monospace',
    } as CSSProperties,
    nav: {
      background: "rgba(22, 19, 15, 0.92)",
      backgroundDark: "rgba(22, 19, 15, 0.92)",
      backgroundLight: "rgba(223, 231, 236, 0.94)",
      font: '"Oswald", sans-serif',
    },
  },
  quill: {
    element: "quill",
    label: "Study",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#e8a317", "#241a05").dark, ...PACK_LEGACY_TOKENS.study.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#e8a317", "#ffffff").light, ...PACK_LEGACY_TOKENS.study.light } as CSSProperties,
    extras: {
      "--color-accent": "#e8a317",
      "--color-accent2": "#f5c86b",
    } as CSSProperties,
    nav: { background: "rgba(18,33,26,0.92)", backgroundDark: "rgba(18,33,26,0.92)", backgroundLight: "rgba(255,250,240,0.94)", font: '"Maname", Georgia, serif' },
  },
  burst: {
    element: "burst",
    label: "Pow",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#f5a300", "#140609").dark, ...PACK_LEGACY_TOKENS.pow.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#f5a300", "#fff8ec").light, ...PACK_LEGACY_TOKENS.pow.light } as CSSProperties,
    extras: {
      "--color-accent": "#f5a300",
      "--color-accent2": "#ffb300",
    } as CSSProperties,
    nav: { background: "rgba(20,6,9,0.92)", backgroundDark: "rgba(20,6,9,0.92)", backgroundLight: "#fff8ec", font: "\"Oswald\", system-ui, sans-serif" },
  },
  orbit: {
    element: "orbit",
    label: "Orrery",
    modes: ["dark","light"],
    tokens: { ...themedTokens("#b08a3e", "#e8eef4").dark, ...PACK_LEGACY_TOKENS.orrery.canonical } as CSSProperties,
    tokensAlt: { ...themedTokens("#b08a3e", "#1b2a3d").light, ...PACK_LEGACY_TOKENS.orrery.light } as CSSProperties,
    extras: {
      "--color-accent": "#b08a3e",
      "--color-accent2": "#2a7f76",
      "--mey-nav-line": "rgba(201, 164, 92, 0.3)",
      "--mey-nav-shadow": "0 12px 40px rgba(2, 8, 20, 0.45)",
    } as CSSProperties,
    nav: { background: "linear-gradient(180deg, #182a42 0%, #101c2c 100%)", backgroundDark: "linear-gradient(180deg, #182a42 0%, #101c2c 100%)", backgroundLight: "linear-gradient(180deg, #f8f1de 0%, #ece0c4 100%)", font: "\"Oswald\", \"Arial Narrow\", sans-serif" },
  },
};

/**
 * `way` (MeyGateway) — wordmark-only element: no eye, no glyph, no gateway
 * seat, so it is deliberately NOT a MeyCoreElement and cannot sit in
 * ELEMENT_THEMES. This export is its single registration home (the registry
 * resolves it as a fallback in getElementTheme): dual modes mirroring the
 * `way` pack in mey.manifest.mjs — canonical dark (void + violet) plus the
 * dawn `tokensAlt`, and a `nav.backgroundLight` so the bar flips with the
 * mode. Token bags derive from PACK_LEGACY_TOKENS.way (generated from
 * themes/way/theme.css) — never hand-mirror them here.
 */
export const WAY_THEME: MeyElementTheme = {
  element: "way",
  label: "Way",
  modes: ["dark", "light"],
  tokens: { ...themedTokens("#9146ef", "#ffffff").dark, ...PACK_LEGACY_TOKENS.way.canonical } as CSSProperties,
  tokensAlt: { ...themedTokens("#9146ef", "#17101f").light, ...PACK_LEGACY_TOKENS.way.light } as CSSProperties,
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
