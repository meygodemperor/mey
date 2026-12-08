import type { ComponentType } from "react";
import { ELEMENT_THEMES, genericTheme } from "./builtin";
import type { MeyElementTheme } from "./types";

/**
 * Element-brand registry. The element IS the brand: twelve themes, one
 * axis. Overrides resolve per element; anything unfilled renders the
 * generic fallback. Unknown elements fall back to neutral — never throw.
 */

const extras = new Map<string, MeyElementTheme>();

/** Runtime theme registration (future use) — built-ins live in builtin.ts. */
export function registerElementTheme(theme: MeyElementTheme): MeyElementTheme {
  extras.set(theme.element, theme);
  return theme;
}

export function getElementTheme(element: string): MeyElementTheme {
  return extras.get(element) ?? (ELEMENT_THEMES as Record<string, MeyElementTheme>)[element] ?? genericTheme(element);
}

export function listElementThemes(): MeyElementTheme[] {
  return (Object.keys(ELEMENT_THEMES) as (keyof typeof ELEMENT_THEMES)[]).map((e) => getElementTheme(e));
}

export type MeyComponentKey =
  | "MeyButton"
  | "MeyCard"
  | "MeyAxialNav"
  | "MeyTitle"
  | "MeyBackground"
  | "MeyCountdown"
  | "MeyDatePicker"
  | "MeyDialog"
  | "MeyDivider"
  | "MeyEmpty"
  | "MeyError"
  | "MeyEyeTag"
  | "MeyGlyphCard"
  | "MeyInput"
  | "MeyLabel"
  | "MeyMap"
  | "MeyNav"
  | "MeyQR"
  | "MeySelect"
  | "MeySkeleton"
  | "MeySwitch"
  | "MeyTablet"
  | "MeyTabs"
  | "MeyTag"
  | "MeyTextarea"
  | "MeyVerdict"
  | "MeyWordmark"
  | "MeyActionButton"
  | "MeyCalendarPicker"
  | "MeyEditableList"
  | "MeyLandingHero"
  | "MeyEyePicker"
  | "MeyShrineEyePicker"
  | "MeyHeroWordmark"
  | "MeyFABSection"
  | "MeyEditorShell"
  | "MeyWorkbench"
  | "MeyPane"
  | "MeyStepper"
  | "MeyStepSection"
  | "MeyReviewList"
  | "MeyViewport"
  | "MeyOutline"
  | "MeySourceView"
  | "MeyInspector"
  | "MeyConsole"
  | "MeyTreeView"
  | "MeyGraphCanvas"
  | "MeyShrineNav"
  | "MeyShell"
  | "MeyLogo"
  | "MeyUnveilCountdown"
  | "MeyBlockNoteView"
  | "MeyStepper"
  | "MeyStepSection"
  | "MeyReviewList";

/** Override for this element, else the generic fallback. */
export function resolveMeyComponent<T>(element: string, key: MeyComponentKey, Fallback: ComponentType<T>): ComponentType<T> {
  const override = getElementTheme(element).components?.[key] as ComponentType<T> | undefined;
  return override ?? Fallback;
}
