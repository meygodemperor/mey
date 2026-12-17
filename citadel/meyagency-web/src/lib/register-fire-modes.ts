import type { CSSProperties } from "react";
import { getElementTheme, registerElementTheme } from "@meymatrix/ui";

/**
 * Fire element, re-registered for THIS app's bundle only.
 *
 * Two kit mechanics collide with the arcade pack (identity: fire):
 *  1. MeyModeProvider clamps ambient mode to the ELEMENT theme's modes
 *     (builtin fire = ["dark"] — brutal is dark-only), so light unclamps
 *     back to dark.
 *  2. MeyTheme paints INLINE legacy-alias vars from the element theme
 *     (builtin fire tokens = brutal's dark set; no tokensAlt), and the
 *     L2 bridge derives every --mey-* from those aliases — inline beats
 *     the pack stylesheet, so pack light tokens never reach paint.
 * Fix: re-register fire with modes [dark, light] and arcade alias token
 * sets (dark = tokens, light = tokensAlt) + arcade font extras. The
 * registry merges per element, so only these keys change; other apps'
 * bundles never import this module.
 *
 * Update: the kit now ships the upstream half — MeyModeProvider takes the
 * bound pack's modes as a `supported` override when theme= is explicit,
 * and MeyShell/MeyTheme paint the pack's generated legacy bag (incl.
 * fonts) at the root in both modes. This module remains for the layer
 * the kit fix does not reach: components that self-scope via
 * themeVarsFor(element, mode) without a packId (e.g. the generic
 * MeyCard after the override clearing below) still resolve the ELEMENT
 * bag, so fire needs its arcade alias sets here.
 */
const builtinFire = getElementTheme("fire");

const ARCADE_DARK = {
  "--background": "#160811",
  "--foreground": "#fff3e8",
  "--card": "#22101c",
  "--card-foreground": "#fff3e8",
  "--popover": "#200d1a",
  "--popover-foreground": "#fff3e8",
  "--primary": "#ff8a1e",
  "--primary-foreground": "#1a0b0b",
  "--secondary": "#301a29",
  "--secondary-foreground": "#fff3e8",
  "--muted": "#301a29",
  "--muted-foreground": "rgba(255, 243, 232, 0.65)",
  "--accent": "#ffe600",
  "--accent-foreground": "#1a0b0b",
  "--destructive": "#ff4757",
  "--destructive-foreground": "#ffffff",
  "--border": "rgba(255, 159, 28, 0.22)",
  "--input": "rgba(255, 159, 28, 0.4)",
  "--ring": "#ff8a1e",
  "--radius": "0.75rem",
};

const ARCADE_LIGHT = {
  "--background": "#fff6ec",
  "--foreground": "#2a1408",
  "--card": "#ffffff",
  "--card-foreground": "#2a1408",
  "--popover": "#ffffff",
  "--popover-foreground": "#2a1408",
  "--primary": "#b34700",
  "--primary-foreground": "#ffffff",
  "--secondary": "#ffedd8",
  "--secondary-foreground": "#2a1408",
  "--muted": "#ffedd8",
  "--muted-foreground": "#7c5a44",
  "--accent": "#ffe600",
  "--accent-foreground": "#2a1408",
  "--destructive": "#d92632",
  "--destructive-foreground": "#ffffff",
  "--border": "#eecfa8",
  "--input": "#d99a55",
  "--ring": "#b34700",
  "--radius": "0.75rem",
};

registerElementTheme({
  ...builtinFire,
  // The builtin fire MeyCard override is the legacy agency.css fork with a
  // hard-coded dark glass background — it paints over the pack in BOTH
  // modes and makes light-mode cards unreadable. Clearing it app-locally
  // restores the default kit MeyCard, voiced by the arcade pack slots.
  components: { ...builtinFire.components, MeyCard: undefined },
  modes: ["dark", "light"],
  tokens: { ...builtinFire.tokens, ...ARCADE_DARK },
  tokensAlt: ARCADE_LIGHT as CSSProperties,
  extras: {
    ...builtinFire.extras,
    "--font-heading": '"Unbounded", system-ui, sans-serif',
    "--font-body": '"Chakra Petch", system-ui, sans-serif',
    "--font-logo": '"Unbounded", system-ui, sans-serif',
    "--font-hero": '"Unbounded", system-ui, sans-serif',
    "--font-label": '"JetBrains Mono", ui-monospace, monospace',
    "--font-mono": '"JetBrains Mono", ui-monospace, monospace',
  } as CSSProperties,
});
