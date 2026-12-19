"use client";

import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import type { MeyMode } from "../brand/types";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { getElementTheme, resolveMeyComponent } from "../brand/registry";
import { useMeyMode } from "../brand/MeyMode";
import { MEY_ENTERPRISE_WORDMARK_LABELS, meyWordmarkAccent, meyWordmarkVars, type MeyWordmarkFont } from "./vars";
import "./wordmark.css";

/**
 * `way` (MeyGateway) is wordmark-only: no eye, no glyph, no gateway seat.
 * Its theme's single home is WAY_THEME in brand/builtin.ts (tokens derived
 * from the generated PACK_LEGACY_TOKENS.way bags) — the registry resolves
 * it in getElementTheme, so this module registers nothing. The hand-mirrored
 * bag that lived here was the F2.11 double-registration drift source.
 */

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
  const label = name ?? MEY_ENTERPRISE_WORDMARK_LABELS[element] ?? getElementTheme(element).label;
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
