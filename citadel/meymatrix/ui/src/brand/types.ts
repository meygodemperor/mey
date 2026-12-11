import type { ComponentType, CSSProperties } from "react";
import type { MeyElement } from "../elements";
import type { MeyComponentKey } from "./keys.gen";

/** Color mode. Dark-first: every element supports dark, some only dark. */
export type MeyMode = "dark" | "light";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Per-component override slots an element theme may fill. Derived from the
 * generated key list, so it can never drift from the manifest. Empty = the
 * generic fallback everywhere. */
export type MeyElementComponents = {
  [K in MeyComponentKey]?: ComponentType<any>;
};

/** The ONLY per-brand voice of the navbar: bar background + text font.
 * Everything else about the nav is generic. */
export interface MeyElementNav {
  background: string;
  /** Per-mode bar surfaces. When set, navs pick by ambient mode; absent
   * entries fall back to `background` (dual-mode elements whose bar must
   * flip with the mode declare both). */
  backgroundDark?: string;
  backgroundLight?: string;
  font: string;
}

export interface MeyElementTheme {
  element: MeyElement;
  label: string;
  /** Supported modes, in preference order. First entry is the default. */
  modes: MeyMode[];
  /** Canonical token set — the element's look. Single-mode elements stop here. */
  tokens: CSSProperties;
  /** Second-mode set — dual elements only. The non-canonical mode. */
  tokensAlt?: CSSProperties;
  /** Element extras merged over both modes: accent2, metals, fonts. */
  extras?: CSSProperties;
  /** Navbar voice: background bar + text font. */
  nav: MeyElementNav;
  components?: MeyElementComponents;
}
