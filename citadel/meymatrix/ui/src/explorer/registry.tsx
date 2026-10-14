import type { ReactNode } from "react";
import type { MeyCoreElement, MeyElement } from "../elements";
import { MeyEye } from "../eye/MeyEye";
import { MeyGateway } from "../gateway/MeyGateway";
import { MeyAxial, type MeyAxialOrigin } from "../axial/MeyAxial";
import { MeyAxialCarousel, type MeyAxialCarouselOrigin } from "../carousel/MeyAxialCarousel";
import { MeyButton, type MeyButtonSize, type MeyButtonVariant } from "../components/MeyButton";
import { MeyCard } from "../components/MeyCard";
import { MeyAxialNav } from "../nav/MeyAxialNav";
import { MeyGlyph } from "../glyphs/MeyGlyph";
import { MeyTitle } from "../title/MeyTitle";
import { MEY_TITLE_FONT_KEYS, meyTitleAccent, type MeyTitleFont } from "../title/vars";
import type { MeyMode } from "../brand/types";
import { EyeGrid, StaticGrid, GatewayDemo, GatewayStatic, GatewayGlyph, AxialEye, AxialEmblem, CarouselSun, CarouselCustom, CarouselGateway, ButtonShowcase, CardShowcase, AxialNavSun, AxialNavLightning, AxialNavVoices, GlyphGrid, TitleShowcase } from "./demos";

/** Control metadata for the Test tab — which widget edits this prop.
 * Untagged props are documentation-only (Props tab) and hidden from Test. */
export type MeyExplorerControl =
  | { kind: "element" }
  | { kind: "select"; options: (string | null)[] }
  | { kind: "elements" }
  | { kind: "number"; min?: number; max?: number; step?: number }
  | { kind: "boolean" }
  | { kind: "color" };

/** A slider knob — writes a direct var on the preview. */
export interface MeyTuningSliderKnob {
  kind: "slider";
  /** CSS var for output, e.g. "--card-pad". */
  key: string;
  label?: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

export interface MeyTuningSection {
  title: string;
  knobs: MeyTuningSliderKnob[];
}

/** A single documented prop. */
export interface MeyExplorerProp {
  name: string;
  type: string;
  default?: string;
  description?: string;
  control?: MeyExplorerControl;
  /** Hide this prop's control unless the current bag satisfies it (e.g. the
   * title `color` only shows for accentless elements). */
  showWhen?: (props: Record<string, unknown>) => boolean;
}

/** A live, renderable example. */
export interface MeyExplorerExample {
  title: string;
  description?: string;
  /** Rendered in the canvas. */
  render: () => ReactNode;
}

/** A catalog entry for one component. */
export interface MeyExplorerEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  status?: "stable" | "beta" | "experimental";
  props?: MeyExplorerProp[];
  examples?: MeyExplorerExample[];
  /** Live Test-tab render from a prop bag. Second arg receives event messages. */
  renderTest?: (props: Record<string, unknown>, onEvent?: (message: string) => void) => ReactNode;
  /** Structural fine-tuning backing the Customize tab. Session-only. */
  customize?: { sections: MeyTuningSection[] };
}

/** The catalog. Hand-authored; one entry per public component. */

/** Basics for button/card — direct vars with per-voice defaults in the panel. */
const BUTTON_SECTIONS: MeyTuningSection[] = [
  { title: "Shape", knobs: [{ kind: "slider", key: "--btn-radius", label: "radius", min: 0, max: 24, step: 1, unit: "px" }] },
];

const CARD_SECTIONS: MeyTuningSection[] = [
  { title: "Shape", knobs: [{ kind: "slider", key: "--card-radius", label: "radius", min: 0, max: 32, step: 1, unit: "px" }] },
  { title: "Spacing", knobs: [{ kind: "slider", key: "--card-pad", label: "padding", min: 0, max: 48, step: 1, unit: "px" }] },
];

export const MEYMATRIX_EXPLORER: MeyExplorerEntry[] = [
  {
    id: "MeyEye",
    name: "MeyEye",
    category: "Components",
    status: "beta",
    description:
      "The eye. Living by default — pointer-following pupil, blink loop, slow per-element idle wander — or static mark with the emblem flag. Geometry resolves from the element.",
    props: [
      { name: "element", type: "MeyElement", description: "Which of the twelve to render. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "size", type: "number", default: "222", description: "Eye width in px — uniform across elements.", control: { kind: "number", min: 66, max: 444, step: 1 } },
      { name: "fluid", type: "boolean", description: "Fill the parent width.", control: { kind: "boolean" } },
      { name: "emblem", type: "boolean", default: "false", description: "Static mark: no follow, no blink, fixed pupil.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Eye", description: "One shared idle loop per element.", render: () => <EyeGrid /> },
      { title: "Emblem", description: "The emblem flag on — no client behavior.", render: () => <StaticGrid /> },
    ],
    renderTest: (p) => (
      <MeyEye
        key={String(p.element ?? "provider")}
        element={p.element as MeyCoreElement | undefined}
        size={p.size as number | undefined}
        fluid={p.fluid as boolean | undefined}
        emblem={p.emblem as boolean | undefined}
      />
    ),
  },
  {
    id: "MeyGlyph",
    name: "MeyGlyph",
    category: "Components",
    status: "beta",
    description:
      "One hand-drawn element glyph, stroked in the ambient color. The full set of twelve, traced from the working canvas.",
    props: [
      { name: "element", type: "MeyElement", description: "Which of the twelve to render. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "size", type: "number", default: "120", description: "Glyph width in px — the em square scales uniformly.", control: { kind: "number", min: 33, max: 333, step: 1 } },
      { name: "fluid", type: "boolean", description: "Fill the parent width.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Glyphs", description: "The hand-drawn set as it lands.", render: () => <GlyphGrid /> },
    ],
    renderTest: (p) => (
      <MeyGlyph
        key={String(p.element ?? "provider")}
        element={p.element as MeyCoreElement | undefined}
        size={p.size as number | undefined}
        fluid={p.fluid as boolean | undefined}
      />
    ),
  },
  {
    id: "MeyGateway",
    name: "MeyGateway",
    category: "Components",
    status: "beta",
    description:
      "The mandala. Twelve eyes in fixed origination — sun and lightning enthroned center, wheel above, tree below. Eye size derives from the gateway width.",
    props: [
      { name: "emblem", type: "boolean", default: "false", description: "Static marks: no follow, no blink.", control: { kind: "boolean" } },
      { name: "glyph", type: "boolean", default: "false", description: "The hand-drawn glyphs in the same twelve seats.", control: { kind: "boolean" } },
      { name: "width", type: "number", default: "444", description: "Gateway viewport width in px.", control: { kind: "number", min: 111, max: 888, step: 1 } },
      { name: "fluid", type: "boolean", description: "Fill the parent width.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Eye", render: () => <GatewayDemo /> },
      { title: "Emblem", render: () => <GatewayStatic /> },
      { title: "Glyph", render: () => <GatewayGlyph /> },
    ],
    renderTest: (p) => (
      <MeyGateway
        width={p.width as number | undefined}
        fluid={p.fluid as boolean | undefined}
        emblem={p.emblem as boolean | undefined}
        glyph={p.glyph as boolean | undefined}
      />
    ),
  },
  {
    id: "MeyTitle",
    name: "MeyTitle",
    category: "Components",
    status: "beta",
    description:
      "The enterprise name for an element — the brand lockup. The `Mey` prefix carries the theme ink (black in light, white in dark); the mark never changes. sun renders the MeyGOD canon, way renders MeyGateway.",
    props: [
      { name: "element", type: '"sun" | "way"', description: "Which element's enterprise title to render. Elements without a title render nothing.", control: { kind: "select", options: ["sun", "way"] } },
      { name: "mode", type: '"dark" | "light"', default: '"dark"', description: "Ink mode — always accepts either, independent of the element's theme modes.", control: { kind: "select", options: ["dark", "light"] } },
      { name: "font", type: "MeyTitleFont", description: "Font for the mark (part 2). The `Mey` prefix is always Chakra Petch.", control: { kind: "select", options: [...MEY_TITLE_FONT_KEYS] } },
      { name: "color", type: "string", description: "Mark color — only tunable when the element has no accent (the title-only `way`).", control: { kind: "color" }, showWhen: (bag) => !meyTitleAccent((bag.element as MeyElement | undefined) ?? "sun") },
      { name: "chisel", type: "number", default: "0.18", description: "Depth (em) of the mark's extruded chisel — the blocky 3D side. 0 disables it.", control: { kind: "number", min: 0, max: 0.4, step: 0.01 }, showWhen: (bag) => !meyTitleAccent((bag.element as MeyElement | undefined) ?? "sun") },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Titles", description: "sun → MeyGOD, way → MeyGateway, over light and dark panels.", render: () => <TitleShowcase /> },
    ],
    renderTest: (p) => {
      const element = (p.element as MeyElement | undefined) ?? "sun";
      const dark = p.mode === "dark";
      return (
        <div className={dark ? "rounded-md bg-neutral-950 p-8" : "rounded-md bg-white p-8"}>
          <MeyTitle
            element={element}
            mode={p.mode as MeyMode | undefined}
            font={p.font as MeyTitleFont | undefined}
            color={p.color as string | undefined}
            chisel={p.chisel as number | undefined}
            style={{ fontSize: 48 }}
          />
        </div>
      );
    },
  },
  {
    id: "MeyAxial",
    name: "MeyAxial",
    category: "Components",
    status: "beta",
    description:
      "The axial. Seven eyes — origin center, sky above, abyss below, four diagonals. Sun and lightning seatings share the same spaces.",
    props: [
      { name: "origin", type: '"sun" | "lightning"', default: '"sun"', description: "Which origin.", control: { kind: "select", options: ["sun", "lightning"] } },
      { name: "emblem", type: "boolean", default: "false", description: "Static marks: no follow, no blink.", control: { kind: "boolean" } },
      { name: "width", type: "number", default: "444", description: "Axial viewport width in px.", control: { kind: "number", min: 111, max: 888, step: 1 } },
      { name: "fluid", type: "boolean", description: "Fill the parent width.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Eye", description: "Both seatings, living.", render: () => <AxialEye /> },
      { title: "Emblem", description: "Both seatings, static.", render: () => <AxialEmblem /> },
    ],
    renderTest: (p) => (
      <MeyAxial
        key={String(p.origin ?? "sun")}
        origin={p.origin as MeyAxialOrigin | undefined}
        width={p.width as number | undefined}
        fluid={p.fluid as boolean | undefined}
        emblem={p.emblem as boolean | undefined}
      />
    ),
  },
  {
    id: "MeyAxialCarousel",
    name: "MeyAxialCarousel",
    category: "Components",
    status: "beta",
    description:
      "The axial ring. Eyes glide through symmetric slots around an enthroned center, wrapping infinitely. Origin presets or an explicit element list.",
    props: [
      { name: "origin", type: '"sun" | "lightning" | "gateway" | null', default: '"sun"', description: "Preset seating; gateway seats all twelve, null requires elements.", control: { kind: "select", options: ["sun", "lightning", "gateway", null] } },
      { name: "elements", type: "MeyElement[]", description: "Explicit eyes; overrides presets.", control: { kind: "elements" } },
      { name: "value", type: "number", description: "Controlled selection.", control: { kind: "number", min: 0, max: 11, step: 1 } },
      { name: "defaultValue", type: "number", default: "0", description: "Uncontrolled initial selection.", control: { kind: "number", min: 0, max: 11, step: 1 } },
      { name: "onChange", type: "(index: number) => void", description: "Selection callback." },
      { name: "emblem", type: "boolean", default: "false", description: "Static marks: no follow, no blink.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Sun preset", description: "Seven eyes, wrapping.", render: () => <CarouselSun /> },
      { title: "Gateway", description: "All twelve in mandala order.", render: () => <CarouselGateway /> },
      { title: "Custom", description: "Null origin, explicit elements.", render: () => <CarouselCustom /> },
    ],
    renderTest: (p, onEvent) => {
      const controlled = typeof p.value === "number";
      const elements = p.elements as MeyCoreElement[] | undefined;
      return (
        <MeyAxialCarousel
          key={`${String(p.origin)}:${elements?.join(",") ?? "preset"}:${controlled ? "c" : `u${String(p.defaultValue)}`}`}
          origin={p.origin as MeyAxialCarouselOrigin | undefined}
          elements={elements}
          {...(controlled ? { value: p.value as number } : { defaultValue: p.defaultValue as number | undefined })}
          onChange={(i) => onEvent?.(`onChange(${i})`)}
          emblem={p.emblem as boolean | undefined}
        />
      );
    },
  },
  {
    id: "MeyButton",
    name: "MeyButton",
    category: "Components",
    status: "beta",
    description:
      "The button. shadcn's classes verbatim over the element theme's tokens — shadow renders the generic fallback, fire and sun re-voice all six variants.",
    props: [
      { name: "element", type: "MeyElement", description: "Which of the twelve to render. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "variant", type: '"default" | "destructive" | "secondary" | "outline" | "ghost" | "link"', default: '"default"', description: "Visual variant — upstream shadcn's vocabulary, closed.", control: { kind: "select", options: ["default", "destructive", "secondary", "outline", "ghost", "link"] } },
      { name: "size", type: '"default" | "sm" | "lg" | "icon"', default: '"default"', description: "Control size — shadcn's scale.", control: { kind: "select", options: ["default", "sm", "lg", "icon"] } },
      { name: "href", type: "string", description: "Render an anchor instead of a button." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Variants", description: "All six variants across shadow, fire, and sun.", render: () => <ButtonShowcase /> },
    ],
    renderTest: (p) => (
      <MeyButton
        key={`${String(p.element)}:${String(p.variant)}:${String(p.size)}`}
        element={p.element as MeyElement | undefined}
        variant={p.variant as MeyButtonVariant | undefined}
        size={p.size as MeyButtonSize | undefined}
      >
        Ember
      </MeyButton>
    ),
    customize: { sections: BUTTON_SECTIONS },
  },
  {
    id: "MeyCard",
    name: "MeyCard",
    category: "Components",
    status: "beta",
    description:
      "The card. shadcn's frame over the element theme's tokens — shadow renders the generic fallback, fire goes gold-glass, sun goes flat canon.",
    props: [
      { name: "element", type: "MeyElement", description: "Which of the twelve to render. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "interactive", type: "boolean", description: "Hover affordance for clickable cards.", control: { kind: "boolean" } },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Elements", description: "Shadow, fire, and sun — living and interactive.", render: () => <CardShowcase /> },
    ],
    renderTest: (p) => {
      const element = (p.element as MeyElement | undefined) ?? "wheel";
      return (
        <MeyCard
          key={`${String(p.element)}:${String(p.interactive)}`}
          element={p.element as MeyElement | undefined}
          interactive={p.interactive as boolean | undefined}
        >
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm font-semibold">Ember card</p>
            <p className="text-sm text-muted-foreground">The element theme voices the frame.</p>
            <MeyButton element={element} variant="default" size="sm">
              Ember
            </MeyButton>
          </div>
        </MeyCard>
      );
    },
    customize: { sections: CARD_SECTIONS },
  },
  {
    id: "MeyAxialNav",
    name: "MeyAxialNav",
    category: "Components",
    status: "beta",
    description:
      "The axial navbar. Seven eyes in a row, selection enthroned center — plain labels beneath the flanks, none for the enthroned. Only the bar background + text font are theme-voiced.",
    props: [
      { name: "element", type: "MeyElement", description: "Which of the twelve voices the bar. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "origin", type: '"sun" | "lightning"', default: '"sun"', description: "Base seating; selection swaps seats with the center.", control: { kind: "select", options: ["sun", "lightning"] } },
      { name: "value", type: "MeyElement | null", description: "Controlled selection (enthroned center)." },
      { name: "defaultValue", type: "MeyElement | null", description: "Uncontrolled initial selection." },
      { name: "onChange", type: "(element: MeyElement) => void", description: "Selection callback." },
      { name: "hrefs", type: "Partial<Record<MeyElement, string>>", description: "Link targets per element; missing renders a button." },
      { name: "activeHref", type: "string", description: "Exact-match active href." },
      { name: "emblem", type: "boolean", default: "false", description: "Static marks: no follow, no blink.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label for the nav." },
      { name: "rightSlot", type: "ReactNode", description: "End-of-row slot (e.g. a mode toggle)." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Sun seating", description: "Uncontrolled selection, sun enthroned.", render: () => <AxialNavSun /> },
      { title: "Lightning seating", description: "Partner seats, lightning enthroned.", render: () => <AxialNavLightning /> },
      { title: "Voices", description: "Fallback, fire, and sun bars.", render: () => <AxialNavVoices /> },
    ],
    renderTest: (p) => (
      <div className="relative min-h-28" key={`${String(p.element)}:${String(p.origin)}:${String(p.emblem)}`}>
        <MeyAxialNav
          element={p.element as MeyElement | undefined}
          origin={p.origin as MeyAxialOrigin | undefined}
          emblem={p.emblem as boolean | undefined}
        />
      </div>
    ),
  },
];

export function meyExplorerCategories(): string[] {
  return [...new Set(MEYMATRIX_EXPLORER.map((e) => e.category))];
}
