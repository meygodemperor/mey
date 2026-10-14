"use client";

import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import type { MeyMode } from "../brand/types";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { registerElementTheme, resolveMeyComponent } from "../brand/registry";
import { MeyWayTitle } from "../components/way/MeyWayTitle";
import { meyTitleAccent, type MeyTitleFont } from "./vars";
import "./title.css";

/**
 * `way` (MeyGateway) is title-only: no eye, no glyph, no gateway seat. It
 * still needs a theme so the standard component registry can resolve its
 * MeyTitle override, so register a neutral one here. Referenced (not a bare
 * side-effect import) — MeyWayTitle is passed in, so it never tree-shakes.
 */
registerElementTheme({
  element: "way",
  label: "Way",
  modes: ["dark", "light"],
  tokens: {},
  nav: { background: "rgba(10, 10, 10, 0.92)", font: "system-ui, sans-serif" },
  components: { MeyTitle: MeyWayTitle },
});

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
