/**
 * The canonical L2 semantic token schema for @meymatrix/ui.
 *
 * Three levels, CSS-first (plan §3.3):
 *   L1 palette    raw values inside a theme file — never encoded with a
 *                 theme id, never read by components.
 *   L2 semantic   the `--mey-*` names below — the ONLY vocabulary components
 *                 may read. Themes declare them; base declares defaults.
 *   L3 utilities  Tailwind v4 `@theme inline` mapping in `theme.css`
 *                 (`--color-primary: var(--mey-accent)`). Never `--mey-*`.
 *
 * Rules enforced by `gen:check` + tests:
 *   - components read only `var(--mey-*)`
 *   - themes declare only tokens listed here
 *   - `base` defines every required token
 *
 * Scale families (radius/space/font/shadow/motion/z) are namespaced by
 * suffix; `wildcard` marks the allowed suffix set.
 */

export interface MeyTokenSpec {
  /** Full L2 name, including the `--mey-` prefix. */
  name: string;
  /** What it means in the component contract. */
  description: string;
  /** For scale families: allowed suffixes (without the prefix). */
  wildcard?: string[];
}

/** Page and surface tokens. */
const surfaces: MeyTokenSpec[] = [
  { name: "--mey-bg", description: "Page background behind everything." },
  { name: "--mey-surface", description: "Card/panel background." },
  { name: "--mey-surface-muted", description: "Recessed surface (secondary fills, wells)." },
  { name: "--mey-overlay", description: "Dialog/popover surface above content." },
  { name: "--mey-line", description: "Hairline borders and dividers." },
  { name: "--mey-line-strong", description: "Emphasized borders (inputs, keylines)." },
  { name: "--mey-shadow", description: "Default elevation shadow." },
  { name: "--mey-nav-bg", description: "Nav bar surface (gradient-capable). Falls back to the element's nav.background when unset." },
  { name: "--mey-nav-line", description: "Nav bar hairline/border color. Transparent when unset." },
  { name: "--mey-nav-shadow", description: "Nav bar elevation shadow. None when unset." },
  { name: "--mey-nav-plate-bg", description: "Axial nav label plate background override." },
  { name: "--mey-nav-plate-ink", description: "Axial nav label plate ink override (defaults to the plate accent)." },
];

/** Ink tokens. */
const inks: MeyTokenSpec[] = [
  { name: "--mey-text", description: "Primary text on bg/surface." },
  { name: "--mey-text-muted", description: "Secondary text; keep AA against surface." },
  { name: "--mey-text-contrast", description: "Text that survives any accent wash." },
];

/** Brand and interaction tokens. */
const brand: MeyTokenSpec[] = [
  { name: "--mey-accent", description: "The theme's brand color." },
  { name: "--mey-accent-ink", description: "Text/icons on top of --mey-accent." },
  { name: "--mey-accent2", description: "Optional secondary brand tone (metals, glows)." },
  { name: "--mey-highlight", description: "Hover/selected wash — NOT the brand color." },
  { name: "--mey-highlight-ink", description: "Text on top of --mey-highlight." },
  { name: "--mey-ring", description: "Focus ring color." },
  { name: "--mey-danger", description: "Destructive/error color." },
  { name: "--mey-success", description: "Positive status (ready, ok, success) — dots, badges, confirmation." },
  { name: "--mey-warning", description: "Attention status (building, pending, warning)." },
  { name: "--mey-info", description: "Informational accent (info counts, neutral highlights)." },
  { name: "--mey-element-accent", description: "Identity seed from the element; themes opt in." },
];

/** Source-view syntax palette (MeySourceView slots): token roles for code
 * surfaces. Optional in packs — base supplies the defaults. */
const source: MeyTokenSpec[] = [
  { name: "--mey-source-key", description: "Source keywords (import/return/if…). " },
  { name: "--mey-source-string", description: "Source string/template literals." },
  { name: "--mey-source-literal", description: "Source numeric/boolean/null literals." },
  { name: "--mey-source-comment", description: "Source comments." },
  { name: "--mey-source-plain", description: "Source plain text/variables." },
  { name: "--mey-source-type", description: "Source types/classes/JSX tags." },
  { name: "--mey-source-fn", description: "Source function calls." },
];

/** Scale families. */
const scales: MeyTokenSpec[] = [
  { name: "--mey-radius-*", description: "Corner scale; --mey-radius-md is the default.", wildcard: ["sm", "md", "lg", "xl", "full"] },
  { name: "--mey-space-*", description: "Spacing rhythm scale (density lives here).", wildcard: ["1", "2", "3", "4", "5", "6"] },
  { name: "--mey-font-*", description: "Type roles, not faces: heading/body/label/logo/mono.", wildcard: ["heading", "body", "label", "logo", "hero", "mono"] },
  { name: "--mey-shadow-*", description: "Named elevations.", wildcard: ["sm", "md", "lg"] },
  { name: "--mey-motion-*", description: "Durations; clamped by prefers-reduced-motion.", wildcard: ["fast", "base", "slow"] },
  { name: "--mey-z-*", description: "Layering scale.", wildcard: ["nav", "overlay", "toast"] },
];

/** Every allowed L2 token. */
export const MEY_L2_TOKENS: readonly MeyTokenSpec[] = [...surfaces, ...inks, ...brand, ...source, ...scales];

/** Tokens every theme must define (after `extends` resolution). */
export const MEY_REQUIRED_TOKENS: readonly string[] = [
  "--mey-bg", "--mey-surface", "--mey-text", "--mey-text-muted",
  "--mey-line", "--mey-accent", "--mey-accent-ink", "--mey-highlight",
  "--mey-ring", "--mey-danger", "--mey-radius-md", "--mey-font-heading", "--mey-font-body",
];

/** True when `name` is an allowed L2 token (wildcards match suffixes). */
export function isMeyL2Token(name: string): boolean {
  for (const spec of MEY_L2_TOKENS) {
    if (!spec.wildcard) {
      if (spec.name === name) return true;
      continue;
    }
    if (!name.startsWith(spec.name.replace("*", ""))) continue;
    const suffix = name.slice(spec.name.indexOf("*"));
    if (spec.wildcard.includes(suffix)) return true;
  }
  return false;
}
