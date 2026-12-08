import type { ComponentType, CSSProperties } from "react";
import type { MeyElement } from "../elements";

/** Color mode. Dark-first: every element supports dark, some only dark. */
export type MeyMode = "dark" | "light";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Per-component override slots an element theme may fill.
 * Grows one entry per Mey* port. Empty = generic fallback everywhere. */
export interface MeyElementComponents {
  MeyButton?: ComponentType<any>;
  MeyCard?: ComponentType<any>;
  MeyAxialNav?: ComponentType<any>;
  MeyTitle?: ComponentType<any>;
  MeyBackground?: ComponentType<any>;
  MeyCountdown?: ComponentType<any>;
  MeyDatePicker?: ComponentType<any>;
  MeyDialog?: ComponentType<any>;
  MeyDivider?: ComponentType<any>;
  MeyEmpty?: ComponentType<any>;
  MeyError?: ComponentType<any>;
  MeyEyeTag?: ComponentType<any>;
  MeyGlyphCard?: ComponentType<any>;
  MeyInput?: ComponentType<any>;
  MeyLabel?: ComponentType<any>;
  MeyMap?: ComponentType<any>;
  MeyNav?: ComponentType<any>;
  MeyQR?: ComponentType<any>;
  MeySelect?: ComponentType<any>;
  MeySkeleton?: ComponentType<any>;
  MeySwitch?: ComponentType<any>;
  MeyTablet?: ComponentType<any>;
  MeyTabs?: ComponentType<any>;
  MeyTag?: ComponentType<any>;
  MeyTextarea?: ComponentType<any>;
  MeyVerdict?: ComponentType<any>;
  MeyWordmark?: ComponentType<any>;
  MeyActionButton?: ComponentType<any>;
  MeyCalendarPicker?: ComponentType<any>;
  MeyEditableList?: ComponentType<any>;
  MeyLandingHero?: ComponentType<any>;
  MeyEyePicker?: ComponentType<any>;
  MeyShrineEyePicker?: ComponentType<any>;
  MeyHeroWordmark?: ComponentType<any>;
  MeyFABSection?: ComponentType<any>;
  MeyEditorShell?: ComponentType<any>;
  MeyWorkbench?: ComponentType<any>;
  MeyPane?: ComponentType<any>;
  MeyViewport?: ComponentType<any>;
  MeyOutline?: ComponentType<any>;
  MeySourceView?: ComponentType<any>;
  MeyInspector?: ComponentType<any>;
  MeyConsole?: ComponentType<any>;
  MeyTreeView?: ComponentType<any>;
  MeyGraphCanvas?: ComponentType<any>;
  MeyShrineNav?: ComponentType<any>;
  MeyShell?: ComponentType<any>;
  MeyLogo?: ComponentType<any>;
  MeyUnveilCountdown?: ComponentType<any>;
  MeyBlockNoteView?: ComponentType<any>;
  MeyStepper?: ComponentType<any>;
  MeyStepSection?: ComponentType<any>;
  MeyReviewList?: ComponentType<any>;
}

/** The ONLY per-brand voice of the navbar: bar background + text font.
 * Everything else about the nav is generic. */
export interface MeyElementNav {
  background: string;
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
