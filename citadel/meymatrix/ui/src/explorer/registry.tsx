import type { ReactNode } from "react";
import type { MeyCoreElement, MeyElement } from "../elements";
import { MeyEye } from "../eye/MeyEye";
import { MeyGateway } from "../gateway/MeyGateway";
import { MeyAxial, type MeyAxialOrigin } from "../axial/MeyAxial";
import { MeyAxialCarousel, type MeyAxialCarouselOrigin } from "../carousel/MeyAxialCarousel";
import { MeyMandalaTabs, type MeyMandalaTabsOrigin } from "../controls/MeyMandalaTabs";
import { MeyGraphEditor } from "../tree/MeyGraphEditor";
import { MeyButton, type MeyButtonSize, type MeyButtonVariant } from "../components/MeyButton";
import { MeyCard } from "../components/MeyCard";
import { MeyAxialNav } from "../nav/MeyAxialNav";
import { MeyEditorShell, MeyWorkbench, MeyPane, MeyViewport, MeyOutline, MeySourceView, MeyInspector, MeyConsole } from "../editor";
import { MeyTreeView, MeyGraphCanvas } from "../tree";
import { MeyGlyph } from "../glyphs/MeyGlyph";
import { MeyTitle } from "../title/MeyTitle";
import { MEY_TITLE_FONT_KEYS, meyTitleAccent, type MeyTitleFont } from "../title/vars";
import type { MeyMode } from "../brand/types";
import { EyeGrid, StaticGrid, GatewayDemo, GatewayStatic, GatewayGlyph, AxialEye, AxialEmblem, CarouselSun, CarouselCustom, CarouselGateway, ButtonShowcase, CardShowcase, AxialNavSun, AxialNavLightning, AxialNavVoices, GlyphGrid, TitleShowcase, WorkbenchDemo, PaneDemo, ViewportDemo, OutlineDemo, SourceViewDemo, InspectorDemo, ConsoleDemo, TreeViewDemo, GraphDemo, DEMO_OUTLINE, DEMO_SOURCE, DEMO_FIELDS, DEMO_CONSOLE, DEMO_TREES, DEMO_NODES, DEMO_EDGES } from "./demos";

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
    id: "MeyMandalaTabs",
    name: "MeyMandalaTabs",
    category: "Components",
    status: "beta",
    description:
      "MeyMandalaTabs — the mandala special case next to MeyTabs (traditional tabs management: strip + panels). Minimized it is the selected tab's eye and name in a little card; open, the sun/lightning axial or the way gateway fills the viewport and only tab eyes wear bottom tags and take picks.",
    props: [
      { name: "origin", type: '"sun" | "lightning" | "way"', default: '"sun"', description: "Which mandala opens.", control: { kind: "select", options: ["sun", "lightning", "way"] } },
      { name: "tabs", type: "MeyMandalaTab[]", description: "The selectable eyes — value, element and bottom-tag label per tab." },
      { name: "value", type: "string", description: "Controlled selected tab value." },
      { name: "defaultValue", type: "string", description: "Uncontrolled initial selected tab value." },
      { name: "onValueChange", type: "(value: string) => void", description: "Fired when a tagged eye is picked." },
      { name: "open", type: "boolean", default: "false", description: "Controlled expanded state — open shows the mandala stage.", control: { kind: "boolean" } },
      { name: "defaultOpen", type: "boolean", default: "false", description: "Uncontrolled initial expanded state.", control: { kind: "boolean" } },
      { name: "onOpenChange", type: '(open: boolean, reason?: "pick" | "dismiss") => void', description: 'Fired on open/close; close-after-pick carries reason "pick".' },
      { name: "onPick", type: "(tab: MeyMandalaTab) => void", description: "Fired with the picked tab before the close." },
      { name: "fixed", type: "boolean", default: "false", description: "Pin the minimized card fixed at the top of the viewport.", control: { kind: "boolean" } },
      { name: "showCard", type: "boolean", default: "true", description: "Render the minimized card (the selector page passes false).", control: { kind: "boolean" } },
      { name: "showArrows", type: "boolean", default: "true", description: "Render the card's previous/next buttons.", control: { kind: "boolean" } },
      { name: "label", type: "string", default: '"Mandala tabs"', description: "Accessible name for the selector." },
    ],
    examples: [
      {
        title: "Minimized card",
        description: "The selected tab at rest — tap it in a real page to open the mandala.",
        render: () => (
          <MeyMandalaTabs
            origin="sun"
            defaultValue="journal"
            tabs={[
              { value: "journal", element: "water", label: "Journal" },
              { value: "mandala", element: "sky", label: "Mandala" },
            ]}
          />
        ),
      },
    ],
    renderTest: (p, onEvent) => (
      <MeyMandalaTabs
        key={`${String(p.origin ?? "sun")}:${String(p.open)}:${String(p.showCard)}:${String(p.showArrows)}:${String(p.fixed)}`}
        origin={p.origin as MeyMandalaTabsOrigin | undefined}
        defaultValue="journal"
        tabs={[
          { value: "journal", element: "water", label: "Journal" },
          { value: "mandala", element: "sky", label: "Mandala" },
        ]}
        {...(typeof p.open === "boolean" ? { open: p.open } : { defaultOpen: p.defaultOpen as boolean | undefined })}
        fixed={p.fixed as boolean | undefined}
        showCard={p.showCard as boolean | undefined}
        showArrows={p.showArrows as boolean | undefined}
        onValueChange={(v) => onEvent?.(`onValueChange(${v})`)}
        onOpenChange={(o, reason) => onEvent?.(`onOpenChange(${o}${reason ? `,${reason}` : ""})`)}
        onPick={(tab) => onEvent?.(`onPick(${tab.value})`)}
      />
    ),
  },
  {
    id: "MeyGraphEditor",
    name: "MeyGraphEditor",
    category: "Components",
    status: "beta",
    description:
      "The drawable block canvas: completed (solid), upcoming (dashed), and mystery (dotted) cards with an eye, title, and description. Click selects with a wobble and a floating menu, hold drags, Link connects two cards. Controlled/uncontrolled value with live onChange.",
    props: [
      { name: "value", type: "MeyGraphEditorValue", description: "Controlled graph value (nodes + edges)." },
      { name: "defaultValue", type: "MeyGraphEditorValue", description: "Uncontrolled initial graph value." },
      { name: "onChange", type: "(value: MeyGraphEditorValue) => void", description: "Fired live on every mutation." },
      { name: "defaultEye", type: "MeyGatewayElement", default: '"sun"', description: "Eye new cards start with." },
      { name: "showPalette", type: "boolean", default: "true", description: "Show the bottom create palette.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible name for the canvas." },
    ],
    examples: [
      {
        title: "Skill graph",
        description: "Three block kinds chained — click a card, hold to drag, use the menu to link or edit.",
        render: () => (
          <div style={{ height: "22rem" }}>
            <MeyGraphEditor
              defaultValue={{
                nodes: [
                  { id: "a", kind: "completed", label: "Basics", eye: "sun", description: "Done", x: 22, y: 35 },
                  { id: "b", kind: "upcoming", label: "Practice", eye: "water", x: 52, y: 62 },
                  { id: "c", kind: "mystery", label: "Advanced", x: 78, y: 38 },
                ],
                edges: [
                  { from: "a", to: "b" },
                  { from: "b", to: "c" },
                ],
              }}
            />
          </div>
        ),
      },
    ],
    renderTest: (p) => (
      <div style={{ height: "22rem" }}>
        <MeyGraphEditor
          showPalette={p.showPalette as boolean | undefined}
          defaultValue={{
            nodes: [
              { id: "a", kind: "completed", label: "Basics", eye: "sun", description: "Done", x: 26, y: 42 },
              { id: "b", kind: "upcoming", label: "Next", eye: "earth", x: 68, y: 58 },
            ],
            edges: [{ from: "a", to: "b" }],
          }}
        />
      </div>
    ),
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
  {
    id: "MeyEditorShell",
    name: "MeyEditorShell",
    category: "Editor",
    status: "beta",
    description:
      "The app frame for engine pages: fills the host's box, never scrolls itself (panes do), optional statusbar strip.",
    props: [
      { name: "element", type: "MeyElement", description: "Which voice the chrome. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "statusbar", type: "ReactNode", description: "Optional bottom status strip." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Frame", description: "A shell with a statusbar over a pane grid.", render: () => <WorkbenchDemo /> },
    ],
    renderTest: (p) => (
      <div className="h-72" key={String(p.element)}>
        <MeyEditorShell element={p.element as MeyElement | undefined} statusbar={<span>Ready</span>}>
          <WorkbenchDemo />
        </MeyEditorShell>
      </div>
    ),
  },
  {
    id: "MeyWorkbench",
    name: "MeyWorkbench",
    category: "Editor",
    status: "beta",
    description:
      "The editor grid: left rail, center stage, right rail, optional bottom bar. Rails drag-resize; the grid never scrolls.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the frames. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "left", type: "MeyPaneProps", description: "Left rail pane (or undefined)." },
      { name: "right", type: "MeyPaneProps", description: "Right rail pane (or undefined)." },
      { name: "bottom", type: "MeyPaneProps", description: "Bottom bar pane (or undefined)." },
      { name: "center", type: "MeyPaneProps", description: "Center stage pane (bare by default)." },
      { name: "leftWidth", type: "number", default: "260", description: "Initial left rail width in px.", control: { kind: "number", min: 120, max: 480, step: 10 } },
      { name: "rightWidth", type: "number", default: "300", description: "Initial right rail width in px.", control: { kind: "number", min: 120, max: 480, step: 10 } },
      { name: "bottomHeight", type: "number", default: "140", description: "Initial bottom bar height in px.", control: { kind: "number", min: 60, max: 320, step: 10 } },
      { name: "layout", type: "{ left?: number; right?: number; bottom?: number }", description: "Controlled rail sizes." },
      { name: "onLayoutChange", type: "(l) => void", description: "Layout callback." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [
      { title: "Grid", description: "Rails, stage, console — drag the handles.", render: () => <WorkbenchDemo /> },
    ],
    renderTest: (p) => (
      <div className="h-72" key={String(p.element)}>
        <MeyWorkbench element={p.element as MeyElement | undefined} left={{ title: "Rail", children: <div className="p-2 text-xs">Left</div> }} center={{ title: "Stage", children: <div className="p-2 text-xs">Stage</div> }} />
      </div>
    ),
  },
  {
    id: "MeyPane",
    name: "MeyPane",
    category: "Editor",
    status: "beta",
    description: "One framed region: title bar with collapse, optional scrolling body.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the frame. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "title", type: "ReactNode", description: "Title bar content (click collapses)." },
      { name: "bare", type: "boolean", default: "false", description: "Hide the title bar.", control: { kind: "boolean" } },
      { name: "scroll", type: "boolean", default: "true", description: "The body scrolls.", control: { kind: "boolean" } },
      { name: "collapsed", type: "boolean", description: "Controlled collapsed state.", control: { kind: "boolean" } },
      { name: "defaultCollapsed", type: "boolean", description: "Initial collapsed state.", control: { kind: "boolean" } },
      { name: "onCollapsedChange", type: "(c: boolean) => void", description: "Collapse callback." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Pane", description: "A titled pane with a scrolling body.", render: () => <PaneDemo /> }],
    renderTest: (p) => (
      <div className="h-40" key={`${String(p.element)}:${String(p.title)}`}>
        <MeyPane element={p.element as MeyElement | undefined} title="Pane">
          <div className="p-3 text-xs opacity-70">Body scrolls inside the pane.</div>
        </MeyPane>
      </div>
    ),
  },
  {
    id: "MeyViewport",
    name: "MeyViewport",
    category: "Editor",
    status: "beta",
    description: "The pan/zoom stage: wheel zooms about the pointer, drag pans, double-click centres. Non-passive wheel — the page never scrolls.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the grid. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "transform", type: "MeyViewportTransform", description: "Controlled camera {x, y, scale}." },
      { name: "defaultTransform", type: "MeyViewportTransform", description: "Initial camera." },
      { name: "onTransformChange", type: "(t) => void", description: "Camera callback." },
      { name: "dots", type: "boolean", default: "false", description: "Dot grid instead of lines.", control: { kind: "boolean" } },
      { name: "controls", type: "boolean", default: "true", description: "Zoom/centre controls in the corner.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Stage", description: "Pan, zoom, centre.", render: () => <ViewportDemo /> }],
    renderTest: (p) => (
      <div className="h-56" key={String(p.element)}>
        <MeyViewport element={p.element as MeyElement | undefined} label="Demo stage">
          <div className="h-24 w-40 rounded border border-current/20" />
        </MeyViewport>
      </div>
    ),
  },
  {
    id: "MeyOutline",
    name: "MeyOutline",
    category: "Editor",
    status: "beta",
    description: "The left-rail hierarchical list: nested rows, chevron expand/collapse, arrow-key navigation, single selection.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the rail. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "items", type: "MeyOutlineItem[]", description: "Rows, nested." },
      { name: "value", type: "string | null", description: "Controlled selection." },
      { name: "defaultValue", type: "string | null", description: "Initial selection." },
      { name: "onSelect", type: "(id: string) => void", description: "Selection callback." },
      { name: "defaultExpanded", type: "string[]", description: "Ids expanded on mount." },
      { name: "expandOnSelect", type: "boolean", default: "true", description: "Selecting expands children.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Outline", description: "Nested rows with selection.", render: () => <OutlineDemo /> }],
    renderTest: (p) => (
      <div className="h-56 overflow-hidden" key={`${String(p.element)}:${String(p.value)}`}>
        <MeyOutline
          element={p.element as MeyElement | undefined}
          items={DEMO_OUTLINE}
          value={p.value as string | undefined ?? "aurorus-art"}
          defaultExpanded={["aurorus"]}
          label="Demo outline"
        />
      </div>
    ),
  },
  {
    id: "MeySourceView",
    name: "MeySourceView",
    category: "Editor",
    status: "beta",
    description: "The code surface: line-numbered gutter, token-coloured text, read-only v1. YAML/JSON/text token palettes.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the surface. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "value", type: "string", description: "The source text." },
      { name: "language", type: '"yaml" | "json" | "text"', default: '"yaml"', description: "Token palette.", control: { kind: "select", options: ["yaml", "json", "text"] } },
      { name: "startLine", type: "number", default: "1", description: "First gutter line.", control: { kind: "number", min: 0, max: 200, step: 1 } },
      { name: "fontSize", type: "number", default: "12.5", description: "Monospace size in px.", control: { kind: "number", min: 8, max: 32, step: 1 } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Source", description: "YAML with a gutter.", render: () => <SourceViewDemo /> }],
    renderTest: (p) => (
      <div className="h-56 overflow-hidden" key={`${String(p.element)}:${String(p.language)}`}>
        <MeySourceView
          element={p.element as MeyElement | undefined}
          value={DEMO_SOURCE}
          language={p.language as "yaml" | "json" | "text" | undefined}
        />
      </div>
    ),
  },
  {
    id: "MeyInspector",
    name: "MeyInspector",
    category: "Editor",
    status: "beta",
    description: "The right-rail property sheet: schema-driven typed rows (text/number/select/color/boolean/expression) in groups.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the rail. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "fields", type: "MeyInspectorField[]", description: "Rows, in order; `group` starts a section." },
      { name: "title", type: "ReactNode", description: "Heading above the first group." },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Inspector", description: "Grouped typed rows.", render: () => <InspectorDemo /> }],
    renderTest: (p) => (
      <div className="h-56 overflow-hidden" key={String(p.element)}>
        <MeyInspector element={p.element as MeyElement | undefined} title="Layer" fields={DEMO_FIELDS} />
      </div>
    ),
  },
  {
    id: "MeyConsole",
    name: "MeyConsole",
    category: "Editor",
    status: "beta",
    description: "The validation strip: severity-tinted rows with a source chip, counters in the header, click-to-source reserved.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the strip. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "rows", type: "MeyConsoleRow[]", description: "Messages." },
      { name: "counts", type: "Partial<Record<severity, number>>", description: "Header counters." },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Console", description: "Info/warn/error rows.", render: () => <ConsoleDemo /> }],
    renderTest: (p) => (
      <div className="h-40 overflow-hidden" key={String(p.element)}>
        <MeyConsole element={p.element as MeyElement | undefined} rows={DEMO_CONSOLE} counts={{ info: 1, warn: 1, error: 1 }} />
      </div>
    ),
  },
  {
    id: "MeyTreeView",
    name: "MeyTreeView",
    category: "Editor",
    status: "beta",
    description: "The vault tree: nested rows with leaf markers, chevron expand/collapse, arrow-key navigation.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the rows. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "items", type: "MeyTreeViewItem[]", description: "Rows, nested." },
      { name: "value", type: "string | null", description: "Controlled selection." },
      { name: "defaultValue", type: "string | null", description: "Initial selection." },
      { name: "onSelect", type: "(id: string) => void", description: "Selection callback." },
      { name: "defaultExpanded", type: "string[]", description: "Ids expanded on mount." },
      { name: "expandOnSelect", type: "boolean", default: "true", description: "Selecting expands children.", control: { kind: "boolean" } },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Vault", description: "Nested tree rows.", render: () => <TreeViewDemo /> }],
    renderTest: (p) => (
      <div className="h-56 overflow-hidden" key={String(p.element)}>
        <MeyTreeView element={p.element as MeyElement | undefined} items={DEMO_TREES} defaultExpanded={["research"]} label="Demo trees" />
      </div>
    ),
  },
  {
    id: "MeyGraphCanvas",
    name: "MeyGraphCanvas",
    category: "Editor",
    status: "beta",
    description: "The node/edge stage: positioned node cards, curved SVG edges with optional labels, pan/zoom via the shared viewport.",
    props: [
      { name: "element", type: "MeyElement", description: "Voice for the nodes. Falls back to MeyProvider.", control: { kind: "element" } },
      { name: "nodes", type: "MeyGraphNodeDef[]", description: "Nodes at world x/y." },
      { name: "edges", type: "MeyGraphEdgeDef[]", description: "Edges between node ids." },
      { name: "value", type: "string | null", description: "Controlled selection." },
      { name: "onSelect", type: "(id: string) => void", description: "Selection callback." },
      { name: "transform", type: "MeyViewportTransform", description: "Controlled camera." },
      { name: "label", type: "string", description: "Accessible label." },
      { name: "className", type: "string" },
      { name: "style", type: "CSSProperties" },
    ],
    examples: [{ title: "Graph", description: "A small research tree.", render: () => <GraphDemo /> }],
    renderTest: (p) => (
      <div className="h-72 overflow-hidden" key={String(p.element)}>
        <MeyGraphCanvas
          element={p.element as MeyElement | undefined}
          nodes={DEMO_NODES}
          edges={DEMO_EDGES}
          value={p.value as string | undefined ?? "flame"}
          label="Demo graph"
        />
      </div>
    ),
  },
];

export function meyExplorerCategories(): string[] {
  return [...new Set(MEYMATRIX_EXPLORER.map((e) => e.category))];
}
