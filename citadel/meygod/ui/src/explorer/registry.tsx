import type { ReactNode } from "react";
import {
  ButtonRow,
  ButtonSizes,
  CardDemo,
  TagRow,
  SkeletonDemo,
  LoadingDemo,
  ErrorDemo,
  EmptyDemo,
  FieldDemo,
  IconDemo,
  BeamDemo,
  ModalDemo,
  DrawerDemo,
  MenuDemo,
} from "./demos";

/** A single documented prop. */
export interface MeyExplorerProp {
  name: string;
  type: string;
  default?: string;
  description?: string;
}

/** A live, renderable example. */
export interface MeyExplorerExample {
  title: string;
  description?: string;
  /** Rendered in the canvas. */
  render: () => ReactNode;
}

/** A catalog entry for one primitive. */
export interface MeyExplorerEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  status?: "stable" | "beta" | "experimental";
  /** True when the primitive has a `brand` scope (shows the brand matrix). */
  branded?: boolean;
  props?: MeyExplorerProp[];
  examples?: MeyExplorerExample[];
}

/** The catalog. Hand-authored; one entry per public primitive. */
export const MEY_EXPLORER: MeyExplorerEntry[] = [
  {
    id: "MeyButton",
    name: "MeyButton",
    category: "Primitives",
    status: "stable",
    branded: true,
    description:
      "The brand-agnostic button. Renders a button or (with href + linkComponent) a link. Tone and size are closed unions a brand may re-skin.",
    props: [
      { name: "brand", type: "MeyEmblem", description: "Enterprise/theme scope (resolved by core)." },
      { name: "tone", type: "MeyTone", default: '"secondary"', description: "Visual weight." },
      { name: "size", type: "MeySize", default: '"md"', description: "Control size." },
      { name: "href", type: "string", description: "Render an anchor when set." },
      { name: "linkComponent", type: "MeyLinkComponent", description: "Link renderer (e.g. Next Link)." },
      { name: "cssVars", type: "CSSProperties", description: "Extra CSS vars, merged before style." },
      { name: "className", type: "string", description: "Merged last." },
      { name: "style", type: "CSSProperties", description: "Merged after tokens." },
    ],
    examples: [
      { title: "Tones", render: () => <ButtonRow /> },
      { title: "Sizes", render: () => <ButtonSizes /> },
    ],
  },
  {
    id: "MeyCard",
    name: "MeyCard",
    category: "Primitives",
    status: "stable",
    branded: true,
    description: "The generic surface panel every brand re-skins.",
    props: [
      { name: "brand", type: "MeyEmblem" },
      { name: "interactive", type: "boolean", default: "false", description: "Hover affordance." },
    ],
    examples: [{ title: "Basic", render: () => <CardDemo /> }],
  },
  {
    id: "MeyTag",
    name: "MeyTag",
    category: "Primitives",
    status: "stable",
    branded: true,
    description: "A small inline label / chip.",
    props: [{ name: "tone", type: "MeyTone", default: '"secondary"' }],
    examples: [{ title: "Tones", render: () => <TagRow /> }],
  },
  {
    id: "MeySkeleton",
    name: "MeySkeleton",
    category: "Feedback",
    status: "stable",
    branded: true,
    description:
      "Loading placeholder. MeySkeleton means loading UI — never the app shell (that is MeyShell).",
    props: [
      { name: "width", type: "string | number", default: '"100%"' },
      { name: "height", type: "string | number", default: '"1em"' },
      { name: "circle", type: "boolean", default: "false" },
    ],
    examples: [{ title: "Text block", render: () => <SkeletonDemo /> }],
  },
  {
    id: "MeyLoading",
    name: "MeyLoading",
    category: "Feedback",
    status: "stable",
    branded: true,
    description: "An indeterminate spinner.",
    props: [
      { name: "size", type: "MeySize", default: '"md"' },
      { name: "label", type: "ReactNode" },
      { name: "block", type: "boolean", default: "false" },
    ],
    examples: [{ title: "Inline + block", render: () => <LoadingDemo /> }],
  },
  {
    id: "MeyError",
    name: "MeyError",
    category: "Feedback",
    status: "stable",
    branded: true,
    description: "The standard failure state. Accepts the Mey action envelope, an Error, or a string.",
    props: [
      { name: "error", type: "MeyActionEnvelope | Error | string" },
      { name: "title", type: "string" },
      { name: "onRetry", type: "() => void" },
    ],
    examples: [{ title: "With retry", render: () => <ErrorDemo /> }],
  },
  {
    id: "MeyEmpty",
    name: "MeyEmpty",
    category: "Feedback",
    status: "stable",
    branded: true,
    description: 'The standard "no data yet" state.',
    props: [
      { name: "title", type: "string", default: '"Nothing here yet"' },
      { name: "description", type: "ReactNode" },
      { name: "icon", type: "ReactNode" },
    ],
    examples: [{ title: "Basic", render: () => <EmptyDemo /> }],
  },
  {
    id: "MeyField",
    name: "MeyField",
    category: "Forms",
    status: "stable",
    branded: true,
    description:
      "A11y wiring for one control (label, description, error, aria-*). Ships no form-state library; pair with any resolver.",
    props: [
      { name: "label", type: "ReactNode" },
      { name: "description", type: "ReactNode" },
      { name: "error", type: "MeyFieldError" },
      { name: "required", type: "boolean" },
    ],
    examples: [{ title: "Input + error", render: () => <FieldDemo /> }],
  },
  {
    id: "MeyIcon",
    name: "MeyIcon",
    category: "Icons",
    status: "stable",
    description: "The Tier-1 generic icon set — 24px grid, currentColor.",
    props: [
      { name: "name", type: "MeyIconName", description: "One of MEY_ICON_NAMES." },
      { name: "size", type: "number | string", default: "20" },
    ],
    examples: [{ title: "Set", render: () => <IconDemo /> }],
  },
  {
    id: "MeyBorderBeam",
    name: "MeyBorderBeam",
    category: "Effects",
    status: "beta",
    branded: true,
    description: "A pure-CSS animated border beam (no motion dependency, honors the motion gate).",
    props: [
      { name: "color", type: "string" },
      { name: "duration", type: "number", default: "4" },
    ],
    examples: [{ title: "Beam", render: () => <BeamDemo /> }],
  },
  {
    id: "MeyModal",
    name: "MeyModal",
    category: "Overlays",
    status: "stable",
    branded: true,
    description: "Shared dialog: portal + focus trap + scroll lock + Escape stack + aria-modal.",
    props: [
      { name: "open", type: "boolean" },
      { name: "onClose", type: "() => void" },
      { name: "title", type: "ReactNode" },
      { name: "size", type: "MeySize", default: '"md"' },
    ],
    examples: [{ title: "Dialog", render: () => <ModalDemo /> }],
  },
  {
    id: "MeyDrawer",
    name: "MeyDrawer",
    category: "Overlays",
    status: "stable",
    branded: true,
    description: "A slide-over panel (Mey-owned a11y).",
    props: [
      { name: "open", type: "boolean" },
      { name: "side", type: '"left" | "right" | "bottom"', default: '"right"' },
    ],
    examples: [{ title: "Right drawer", render: () => <DrawerDemo /> }],
  },
  {
    id: "MeyMenu",
    name: "MeyMenu",
    category: "Overlays",
    status: "stable",
    branded: true,
    description: "An anchored popover menu (focus trap, outside click, Escape).",
    props: [
      { name: "trigger", type: "ReactElement" },
      { name: "align", type: '"start" | "end"', default: '"start"' },
    ],
    examples: [{ title: "Menu", render: () => <MenuDemo /> }],
  },
];

/** All categories present in the catalog, in catalog order. */
export function meyExplorerCategories(): string[] {
  const seen: string[] = [];
  for (const e of MEY_EXPLORER) if (!seen.includes(e.category)) seen.push(e.category);
  return seen;
}

export function meyExplorerEntry(id: string): MeyExplorerEntry | undefined {
  return MEY_EXPLORER.find((e) => e.id === id);
}
