import type { CSSProperties, ComponentType, ReactNode } from "react";

/**
 * @meygod/ui — shared contracts for every primitive.
 *
 * These are the *brand-agnostic* types. Core narrows `MeyBrandKey` to the
 * concrete `MeyEmblem` union (the enterprise axis) and owns the registry.
 */

/**
 * An open enterprise/theme key. Core narrows this to `MeyEmblem`.
 *
 * NOTE: on `MeyEye` the *same prop name* (`brand`) carries the sigil-geometry
 * axis typed `MeyEyeBrand`. The type disambiguates the two axes.
 */
export type MeyBrandKey = string;

/** Shared control sizes. Closed union — brands may re-skin, not extend. */
export type MeySize = "sm" | "md" | "lg";

/** Visual weight, independent of the enterprise brand. */
export type MeyTone =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "success"
  | "warning"
  | "info"
  | "neutral";

/** Motion policy from the theme engine. */
export type MeyMotion = "auto" | "full" | "calm" | "off";

/** A link renderer — lets primitives render Next `Link` without depending on it. */
export type MeyLinkComponent = ComponentType<{
  href: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  [key: string]: unknown;
}>;

/**
 * The standard props every Mey primitive accepts.
 *
 * Contract: `className` always merges last; `style` always merges **after**
 * any brand tokens/cssVars so a call site can always win; `brand` selects the
 * CSS scope (`data-mey-brand`).
 */
export interface MeyBaseProps {
  /** Enterprise/theme scope key. Core narrows this to `MeyEmblem`. */
  brand?: MeyBrandKey;
  /** Extra CSS custom properties applied to the root (merged after tokens). */
  cssVars?: CSSProperties;
  className?: string;
  /** Inline style — merged **after** tokens and `cssVars`. */
  style?: CSSProperties;
}

/** Renders a native element or a link, depending on `href`. */
export type MeyAsLink = {
  href?: string;
  /** Link renderer for `href` (e.g. Next `Link`). Defaults to `<a>`. */
  linkComponent?: MeyLinkComponent;
};
