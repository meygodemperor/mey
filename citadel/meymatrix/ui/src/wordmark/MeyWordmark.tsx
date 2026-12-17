"use client";

import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import type { MeyMode } from "../brand/types";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { getElementTheme, registerElementTheme, resolveMeyComponent } from "../brand/registry";
import { useMeyMode } from "../brand/MeyMode";
import { MeyWayWordmark } from "../components/way/MeyWayWordmark";
import { MeyWayTitle } from "../components/way/MeyWayTitle";
import { meyWordmarkAccent, meyWordmarkVars, type MeyWordmarkFont } from "./vars";
import "./wordmark.css";

/**
 * `way` (MeyGateway) is wordmark-only: no eye, no glyph, no gateway seat. It
 * still needs a theme so the standard component registry can resolve its
 * MeyWordmark/MeyTitle overrides, and the gateway site uses that theme for
 * its shell, buttons and countdown. This is the SINGLE `way` registration —
 * MeyTitle.tsx no longer registers a stub that clobbered these tokens
 * (F2.11). Referenced (not a bare side-effect import) — the lockups are
 * passed in, so it never tree-shakes.
 */
registerElementTheme({
  element: "way",
  label: "Way",
  modes: ["dark", "light"],
  tokens: {
    "--background": "#07060a",
    "--foreground": "#f4f1ea",
    "--card": "#0e0b14",
    "--card-foreground": "#f4f1ea",
    "--popover": "#0e0b14",
    "--popover-foreground": "#f4f1ea",
    "--primary": "#9146ef",
    "--primary-foreground": "#ffffff",
    "--secondary": "#171221",
    "--secondary-foreground": "#f4f1ea",
    "--muted": "#171221",
    "--muted-foreground": "#9a9488",
    "--accent": "#9146ef",
    "--accent-foreground": "#ffffff",
    "--destructive": "#e04a4a",
    "--destructive-foreground": "#ffffff",
    "--border": "rgba(244, 241, 234, 0.12)",
    "--input": "rgba(244, 241, 234, 0.16)",
    "--ring": "#9146ef",
    "--radius": "0.25rem",
  } as CSSProperties,
  // Dawn register — mirrors PACK_LEGACY_TOKENS.way.light (packs.gen.ts,
  // generated from themes/way/theme.css) so this registration does not
  // clamp the pack back to dark-only.
  tokensAlt: {
    "--background": "#f4f1ea",
    "--foreground": "#17101f",
    "--card": "#fffdf8",
    "--card-foreground": "#17101f",
    "--popover": "#fffdf8",
    "--popover-foreground": "#17101f",
    "--primary": "#6d28d9",
    "--primary-foreground": "#ffffff",
    "--secondary": "#e9e2d4",
    "--secondary-foreground": "#17101f",
    "--muted": "#e9e2d4",
    "--muted-foreground": "#564e66",
    "--accent": "#ede9fe",
    "--accent-foreground": "#2e1065",
    "--destructive": "#b3261e",
    "--border": "rgba(23, 16, 31, 0.16)",
    "--input": "rgba(109, 40, 217, 0.38)",
    "--ring": "#6d28d9",
    "--radius": "0.25rem",
  } as CSSProperties,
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
});

export interface MeyWordmarkProps {
  /** The element whose enterprise title to render. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Override the mark (part 2). The `Mey` prefix is never tunable. Sun and
   * lightning honour it; the fire and way canon lockups ignore it. */
  name?: string;
  /** Force a mode — the prefix ink only. Defaults to the ambient mode, and
   * ALWAYS accepts either (a light-only element can still render dark). */
  mode?: MeyMode;
  /** Font for the mark (part 2). Defaults to the element's own voice. The
   * `Mey` prefix is always Chakra Petch. */
  font?: MeyWordmarkFont;
  /** Mark color — honored ONLY when the element has no accent of its own
   * (e.g. the wordmark-only `way`); elsewhere the accent always wins. */
  color?: string;
  /** Depth (em) of the mark's extruded "chisel" — the Twitch-style blocky
   * 3D side. `0` disables it. Only elements whose mark carries a chisel use
   * it (currently `way`). */
  chisel?: number;
  className?: string;
  style?: CSSProperties;
}

export interface MeyWordmarkImplProps extends MeyWordmarkProps {
  element: MeyElement;
  /** The element theme's accent, if any — the mark color when present. */
  accent?: string;
}

/**
 * MeyWordmark — the enterprise name for an element, as the brand lockup.
 *
 * Two parts: the `Mey` prefix carries the theme ink (black in light, white
 * in dark) and the mark never changes color unless the element has no accent
 * (then `color` tunes it). Resolves through the element's component override
 * via `resolveMeyComponent`, so a brand re-builds the lockup, not just
 * re-skins it.
 */
export function MeyWordmark(props: MeyWordmarkProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyWordmark");
  const accent = meyWordmarkAccent(element);
  const Impl = resolveMeyComponent<MeyWordmarkImplProps>(element, "MeyWordmark", MeyWordmarkFallback);
  return <Impl {...props} element={element} accent={accent} />;
}

/**
 * Generic title: `Mey` in Chakra Petch with the mode ink, the element label
 * in Oswald with its accent. Fire, sun and way override this with their canon
 * lockups; every other element gets this one.
 */
function MeyWordmarkFallback({ element, name, mode: modeProp, accent, color, font, className, style }: MeyWordmarkImplProps) {
  const { mode: ambient } = useMeyMode();
  const mode = modeProp ?? ambient;
  const label = name ?? getElementTheme(element).label;
  const classes = ["mey-wordmark", "mey-wordmark--generic", className].filter(Boolean).join(" ");
  return (
    <span
      className={classes}
      data-mey-wordmark
      data-wordmark-element={element}
      data-mode={mode}
      style={{ ...meyWordmarkVars({ accent, color, font }), ...style }}
      role="img"
      aria-label={`Mey${label}`}
    >
      <span className="mey-wordmark__mey">Mey</span>
      <span className="mey-wordmark__mark">{label}</span>
    </span>
  );
}
