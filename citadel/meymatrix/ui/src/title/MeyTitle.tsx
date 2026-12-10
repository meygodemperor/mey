"use client";

import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import type { MeyMode } from "../brand/types";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { meyTitleAccent, type MeyTitleFont } from "./vars";
import "./title.css";

/**
 * The `way` theme (tokens + MeyTitle/MeyWordmark overrides) registers once in
 * wordmark/MeyWordmark.tsx. This module used to register a stub here with
 * empty tokens, which clobbered the real theme depending on import order
 * (F2.11) — now `registerElementTheme` merges and there is one home.
 */


export interface MeyTitleProps {
  /** The element whose enterprise title to render. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Force a mode — the prefix ink only. Defaults to the ambient mode, and
   * ALWAYS accepts either (a light-only element can still render dark). */
  mode?: MeyMode;
  /** Font for the mark (part 2). Defaults to the element's own voice. The
   * `Mey` prefix is always Chakra Petch. */
  font?: MeyTitleFont;
  /** Mark color — honored ONLY when the element has no accent of its own
   * (e.g. the title-only `way`); elsewhere the accent always wins. */
  color?: string;
  /** Depth (em) of the mark's extruded "chisel" — the Twitch-style blocky
   * 3D side. `0` disables it. Only elements whose mark carries a chisel use
   * it (currently `way`). */
  chisel?: number;
  className?: string;
  style?: CSSProperties;
}

export interface MeyTitleImplProps extends MeyTitleProps {
  element: MeyElement;
  /** The element theme's accent, if any — the mark color when present. */
  accent?: string;
}

/**
 * MeyTitle — the enterprise name for an element, as the brand lockup.
 *
 * Two parts: the `Mey` prefix carries the theme ink (black in light, white
 * in dark) and the mark never changes color unless the element has no accent
 * (then `color` tunes it). Resolves through the element's component override
 * via `resolveMeyComponent`, so a brand re-builds the lockup, not just
 * re-skins it. Elements with no title yet render nothing.
 */
export function MeyTitle(props: MeyTitleProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTitle");
  const accent = meyTitleAccent(element);
  const Impl = resolveMeyComponent<MeyTitleImplProps>(element, "MeyTitle", MeyTitleFallback);
  return <Impl {...props} element={element} accent={accent} />;
}

/** Elements without a title yet render nothing. */
function MeyTitleFallback() {
  return null;
}
