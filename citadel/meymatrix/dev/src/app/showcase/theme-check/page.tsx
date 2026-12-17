import type { Metadata } from "next";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import {
  MeyActionButton,
  MeyActionCard,
  MeyMasterDetailLayout,
  MeyActivityBar,
  MeyAxial,
  MeyAxialNav,
  MeyBackground,
  MeyBreadcrumb,
  MeyButton,
  MeyCard,
  MeyComposer,
  MeyConsole,
  MeyCountdown,
  MeyCultName,
  MeyCryptoName,
  MeyDivider,
  MeyDockNav,
  MeyEditorShell,
  MeyEmpty,
  MeyError,
  MeyEye,
  MeyEyePicker,
  MeyEyeTag,
  MeyFABSection,
  MeyGlyph,
  MeyGlyphCard,
  MeyGlyphFrieze,
  MeyHeroWordmark,
  MeyIcon,
  MeyInlineWordmark,
  MeyInput,
  MeyInspector,
  MeyKbd,
  MeyKbdSequence,
  MeyLabel,
  MeyLandingHero,
  MeyMap,
  MeyMapLegend,
  MeyGraphEditor,
  MeyMandalaTabs,
  MeyMessageBubble,
  MeyMinimap,
  MeyNav,
  MeyOgCard,
  MeyOutline,
  MeyPageHeader,
  MeyPane,
  MeyPermissionCard,
  MeyBugTicket,
  MeyMiniMandala,
  MeyQR,
  MeyRailNav,
  MeyGraphCanvas,
  MeyReviewList,
  MeySelect,
  MeySessionRow,
  MeySettingRow,
  MeyShrineEyePicker,
  MeySkeleton,
  MeySkeletonText,
  MeySourceView,
  MeyStatusBar,
  MeyStatusBarItem,
  MeyStepSection,
  MeySwitch,
  MeyTable,
  MeyTablet,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
  MeyTag,
  MeyTextarea,
  MeyTheme,
  MeyTitle,
  MeyTitleBar,
  MeyToolCallCard,
  MeyTreeView,
  MeyViewport,
  MeyWordmark,
  MeyWorkbench,
} from "@meymatrix/ui";
import {
  A11yOverlay,
  AxialDemo,
  DateDemo,
  DialogDemo,
  EditorTabsDemo,
  EditableListDemo,
  InspirePanel,
  QuickInputDemo,
  StepperDemo,
  TerminalDemo,
  ToastDemo,
  VerdictDemo,
} from "./demos";
import { HashScroll } from "./HashScroll";
import { MeyAxialCards } from "@meymatrix/ui/axial";
import { MeyAxialFloatingActionCarousel } from "@meymatrix/ui/carousel";
import { MeyPrintDeck } from "@meymatrix/ui/print";
import type { MeyCoreElement } from "@meymatrix/ui/elements";
import "@meymatrix/ui/themes/base";
import "@meymatrix/ui/themes/neutral";
import "@meymatrix/ui/themes/porcelain";
import "@meymatrix/ui/themes/brutal";
import "@meymatrix/ui/themes/paper";
import "@meymatrix/ui/themes/signal";
import "@meymatrix/ui/themes/way";
import "@meymatrix/ui/themes/geist";
import "@meymatrix/ui/themes/lantern";
import "@meymatrix/ui/themes/furnace";
import "@meymatrix/ui/themes/study";
import "@meymatrix/ui/themes/pow";
import "@meymatrix/ui/themes/flare";
import "@meymatrix/ui/themes/struggle";
import "@meymatrix/ui/themes/orrery";
import "@meymatrix/ui/themes/earth";
import "@meymatrix/ui/themes/water";
import "@meymatrix/ui/themes/cloister";
import "@meymatrix/ui/themes/fortress";
import "@meymatrix/ui/themes/observatory";
import "@meymatrix/ui/themes/probe";
import "@meymatrix/ui/themes/charge";
import "@meymatrix/ui/themes/depot";
import "@meymatrix/ui/themes/aperture";

export const metadata: Metadata = {
  title: "Theme check — every component, every pack",
  description:
    "Generic fixture page rendering every Mey component under a chosen theme pack and mode. Screenshot it to iterate a theme before building an app on it.",
  robots: { index: false, follow: false },
};

/**
 * Theme-check template page (loop round 8): app-agnostic fixtures for
 * EVERY kit component under one pack+mode, selected by query params:
 *   /showcase/theme-check?theme=geist&mode=light
 * Workflow for a new pack: create it (mey_new_theme), add its CSS import
 * + PACKS row below, screenshot both modes here, iterate voices — before
 * scaffolding any app. Unknown themes fall back to neutral so the page
 * never hard-fails mid-iteration.
 */
type PackInfo = { id: string; modes: ("dark" | "light")[] };

/** Pack list derived from the manifest at request time — a newly created
 * pack appears here with zero page edits (its CSS import above is the
 * only manual line, per the theme-design skill). */
function packsFromManifest(): PackInfo[] {
  try {
    const manifest = readFileSync(join(process.cwd(), "..", "ui", "mey.manifest.mjs"), "utf8");
    const block = manifest.slice(manifest.indexOf("export const themes = {"));
    const packs: PackInfo[] = [];
    for (const m of block.slice(0, block.indexOf("\n};")).matchAll(/^\s{2}(\w+): \{[^}]*modes: \[([^\]]*)\]/gm)) {
      const modes = [...m[2].matchAll(/"(dark|light)"/g)].map((x) => x[1] as "dark" | "light");
      if (m[1] !== "base" && modes.length) packs.push({ id: m[1], modes });
    }
    return packs.length ? packs : FALLBACK_PACKS;
  } catch {
    return FALLBACK_PACKS;
  }
}

const FALLBACK_PACKS: PackInfo[] = [
  { id: "neutral", modes: ["dark", "light"] },
  { id: "porcelain", modes: ["light"] },
  { id: "brutal", modes: ["dark"] },
  { id: "paper", modes: ["light", "dark"] },
  { id: "signal", modes: ["dark"] },
  { id: "way", modes: ["dark", "light"] },
  { id: "geist", modes: ["dark", "light"] },
  { id: "lantern", modes: ["dark", "light"] },
];

/** Stable per-fixture anchor: slug of the fixture name, so agents can link
 *  `#<slug>` (e.g. `#meybutton-variants-sizes`) and screenshot one fixture
 *  instead of scroll-hunting. Fixture names on this page are unique. */
function fixtureSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function Fixture({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure id={fixtureSlug(name)} className="flex scroll-mt-6 flex-col gap-2">
      <figcaption className="font-mono text-[11px] tracking-widest uppercase opacity-60">{name}</figcaption>
      <div className="rounded-lg border p-4">{children}</div>
    </figure>
  );
}

function Section({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section id={id} className="flex flex-col gap-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const SOURCE_SAMPLE = `import { useState } from "react";

// Fixture source for palette checks.
export function Fixture() {
  const [ready, setReady] = useState(false);
  return <button onClick={() => setReady(true)}>Go</button>;
}`;

const MAP_POINTS = [
  { id: "alpha", lat: 50.85, lon: 4.35, label: "Station Alpha", detail: "North lookout" },
  { id: "beta", lat: 51.22, lon: 4.4, label: "Station Beta", detail: "Harbour watch" },
];
const MAP_ZONES = [
  { id: "z1", label: "Watch zone", ring: [[4.1, 50.7], [4.6, 50.7], [4.6, 51.1], [4.1, 51.1]] as [number, number][] },
];

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;

function listInspireFiles(theme: string): string[] {
  try {
    return readdirSync(join(process.cwd(), "public", "inspire", theme))
      .filter((name) => IMAGE_EXT.test(name))
      .sort();
  } catch {
    return [];
  }
}

export default async function ThemeCheckPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; mode?: string; ref?: string | string[]; shot?: string; a11y?: string }>;
}) {
  const { theme: themeParam, mode: modeParam, ref: refParam, shot, a11y } = await searchParams;
  const cleanShot = shot === "1";
  const initialRefs = refParam ? (Array.isArray(refParam) ? refParam : [refParam]) : [];
  const PACKS = packsFromManifest();
  // Default view = the sun theme MeyAvatar ships (flare, light) so cards
  // and action buttons render with their sun dressing (ink ring + hard
  // shadow) out of the box; other packs stay reachable via ?theme=<id>.
  const pack = PACKS.find((p) => p.id === themeParam) ?? PACKS.find((p) => p.id === "flare") ?? PACKS[0];
  const mode = pack.modes.includes(modeParam as "dark" | "light")
    ? (modeParam as "dark" | "light")
    : pack.modes.includes("light")
      ? "light"
      : pack.modes[0];

  return (
    /* The selected pack owns the page ground too (paper for light
     * packs, ink for dark) — wrapping <main> in MeyTheme lets the
     * ground resolve the pack's bg token instead of the showcase
     * shell's dark chrome. Packs with a halftone plate class
     * (pow/flare: `.<id>-halftone`) get the dot field on the ground. */
    <MeyTheme theme={pack.id} mode={mode}>
    <main
      data-theme-check
      className={`w-full ${pack.id}-halftone`}
      style={{
        backgroundColor: "var(--mey-bg)",
        color: "var(--mey-text)",
        /* Flare's sunrise composite for the showcase ground: the sun
         * stage rays + glow the app shell provides in situ. */
        ...(pack.id === "flare"
          ? {
              /* Sunrise layers only — the dots come from the pack's
               * .flare-halftone ::before (masked there, behind the
               * content; a mask on <main> itself would fade the
               * fixtures too). */
              backgroundImage:
                "repeating-conic-gradient(from 0deg at 50% -12%, rgba(255,68,0,0.13) 0deg 6deg, transparent 6deg 12deg), radial-gradient(ellipse 90% 55% at 50% -5%, rgba(255,122,26,0.22), transparent 65%)",
            }
          : {}),
      }}
    >
    <div className="mx-auto max-w-6xl px-4 py-8">
      <HashScroll />
      <header className="mb-6">
        {!cleanShot && <h1 className="mb-1 text-2xl font-semibold">Theme check — {pack.id} · {mode}</h1>}
        {!cleanShot && <p className="mb-4 max-w-3xl text-sm opacity-70">
          Every kit component under one pack+mode. To iterate a new theme: point this page at it
          (<code>?theme=&lt;id&gt;&amp;mode=&lt;mode&gt;</code>), screenshot, fix voices in the pack, reload.
          New pack? Add its CSS import + PACKS row in this file first.
        </p>}
        {!cleanShot && (
        <>
        <nav aria-label="Pack switcher" className="flex flex-wrap gap-1.5">
          {PACKS.flatMap((p) =>
            p.modes.map((m) => (
              <a
                key={`${p.id}:${m}`}
                href={`/showcase/theme-check?theme=${p.id}&mode=${m}`}
                className="rounded-full border px-3 py-1 text-xs"
                aria-current={p.id === pack.id && m === mode ? "true" : undefined}
                style={p.id === pack.id && m === mode ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)" } : undefined}
              >
                {p.id} · {m}
              </a>
            )),
          )}
        </nav>
        <a
          href={`/showcase/theme-check?theme=${pack.id}&mode=${mode}${a11y === "1" ? "" : "&a11y=1"}`}
          className="mt-3 inline-block rounded-full border px-3 py-1 text-xs"
          aria-pressed={a11y === "1"}
        >
          Accessibility overlay {a11y === "1" ? "on" : "off"}
        </a>
        <nav aria-label="Sections" className="mt-3 flex flex-wrap gap-1.5 text-xs">
          {(["controls", "surfaces", "nav", "patterns", "workbench", "feedback"] as const).map((id) => (
            <a key={id} href={`#${id}`} className="rounded-full border px-3 py-1 capitalize">
              {id}
            </a>
          ))}
        </nav>
        </>
        )}
      </header>

      <InspirePanel theme={pack.id} files={listInspireFiles(pack.id)} initialUrls={initialRefs} />

      {a11y === "1" && <A11yOverlay />}
        <div className="flex flex-col gap-12">
          <Section title="Controls" id="controls">
            <Fixture name="MeyButton variants + sizes">
              <div className="flex flex-wrap items-center gap-2">
                <MeyButton>Default</MeyButton>
                <MeyButton variant="secondary">Secondary</MeyButton>
                <MeyButton variant="outline">Outline</MeyButton>
                <MeyButton variant="ghost">Ghost</MeyButton>
                <MeyButton variant="destructive">Destructive</MeyButton>
                <MeyButton variant="link">Link</MeyButton>
                <MeyButton size="sm">Small</MeyButton>
                <MeyButton size="lg">Large</MeyButton>
                <MeyButton size="icon" aria-label="Icon button">
                  <MeyIcon name="plus" />
                </MeyButton>
              </div>
            </Fixture>
            <Fixture name="MeyActionButton">
              <div className="flex flex-wrap gap-2">
                {(["plus", "check", "x", "arrowRight", "mic"] as const).map((icon) => (
                  <MeyActionButton key={icon} icon={icon} label={`${icon} action`} />
                ))}
              </div>
            </Fixture>
            <Fixture name="MeyLabel + MeyInput + MeyTextarea + MeySelect + MeySwitch">
              <div className="flex max-w-md flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <MeyLabel htmlFor="tc-input">Name</MeyLabel>
                  <MeyInput id="tc-input" placeholder="Fixture input" />
                </div>
                <MeyTextarea aria-label="Fixture textarea" placeholder="Fixture textarea" rows={2} />
                <MeySelect aria-label="Fixture select" defaultValue="a">
                  <option value="a">Option A</option>
                  <option value="b">Option B</option>
                </MeySelect>
                <label className="flex items-center gap-2 text-sm">
                  <MeySwitch defaultChecked aria-label="Fixture switch" /> Switch on
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <MeySwitch aria-label="Fixture switch off" /> Switch off
                </label>
              </div>
            </Fixture>
            <Fixture name="MeyTabs">
              <MeyTabs defaultValue="one">
                <MeyTabsList>
                  <MeyTabsTrigger value="one">One</MeyTabsTrigger>
                  <MeyTabsTrigger value="two">Two</MeyTabsTrigger>
                </MeyTabsList>
                <MeyTabsContent value="one">First panel.</MeyTabsContent>
                <MeyTabsContent value="two">Second panel.</MeyTabsContent>
              </MeyTabs>
            </Fixture>
            <Fixture name="MeyMandalaTabs (minimized)">
              <MeyMandalaTabs
                origin="sun"
                defaultValue="journal"
                tabs={[
                  { value: "journal", element: "water", label: "Journal" },
                  { value: "mandala", element: "sky", label: "Mandala" },
                ]}
              />
            </Fixture>
            {/* Expanded states — contained in their own fixture sections
                (.tc-mandala-contained re-anchors the fixed stage into the
                reserved block) so pack screenshots capture each origin
                without stages overlaying the page. */}
            <style>{`
              .tc-mandala-contained { position: relative; height: 34rem; }
              .tc-mandala-contained .mey-mandala-tabs__stage {
                position: absolute; top: 0; bottom: 0; inset-inline: 0; z-index: 1;
              }
            `}</style>
            <Fixture name="MeyMandalaTabs (expanded sun)">
              <div className="tc-mandala-contained">
                <MeyMandalaTabs
                  origin="sun"
                  defaultOpen
                  defaultValue="journal"
                  tabs={[
                    { value: "journal", element: "water", label: "Journal" },
                    { value: "mandala", element: "sky", label: "Mandala" },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyMandalaTabs (expanded lightning)">
              <div className="tc-mandala-contained">
                <MeyMandalaTabs
                  origin="lightning"
                  defaultOpen
                  defaultValue="gloss"
                  tabs={[
                    { value: "mandala", element: "sky", label: "Mandala" },
                    { value: "gloss", element: "tree", label: "Gloss" },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyMandalaTabs (expanded way)">
              <div className="tc-mandala-contained">
                <MeyMandalaTabs
                  origin="way"
                  defaultOpen
                  defaultValue="mandala"
                  tabs={[
                    { value: "journal", element: "water", label: "Journal" },
                    { value: "mandala", element: "sky", label: "Mandala" },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyMandalaTabs (expanded sun, no card)">
              <div className="tc-mandala-contained">
                <MeyMandalaTabs
                  origin="sun"
                  defaultOpen
                  showCard={false}
                  defaultValue="journal"
                  tabs={[
                    { value: "journal", element: "water", label: "Journal" },
                    { value: "mandala", element: "sky", label: "Mandala" },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyGraphEditor (interactive)">
              <div style={{ height: "20rem" }}>
                <MeyGraphEditor
                  defaultValue={{
                    nodes: [
                      { id: "a", kind: "completed", label: "Basics", eye: "sun", description: "Done", x: 24, y: 38 },
                      { id: "b", kind: "upcoming", label: "Practice", eye: "earth", x: 55, y: 62 },
                      { id: "c", kind: "mystery", label: "Advanced", x: 80, y: 36 },
                    ],
                    edges: [
                      { from: "a", to: "b" },
                      { from: "b", to: "c" },
                    ],
                  }}
                />
              </div>
            </Fixture>
            <Fixture name="MeyTag variants">
              <div className="flex flex-wrap gap-2">
                <MeyTag>Default</MeyTag>
                <MeyTag variant="secondary">Secondary</MeyTag>
                <MeyTag variant="outline">Outline</MeyTag>
              </div>
            </Fixture>
            <Fixture name="MeyStepper (interactive)">
              <StepperDemo />
            </Fixture>
            <Fixture name="MeyStepSection + MeyReviewList">
              <div className="flex max-w-md flex-col gap-3">
                <MeyStepSection icon={<MeyIcon name="files" size={14} />} title="Details" count={2}>
                  <p className="text-sm">Section body fixture.</p>
                </MeyStepSection>
                <MeyReviewList
                  title="Review"
                  rows={[
                    { label: "Name", value: "Fixture" },
                    { label: "Mode", value: "Preview" },
                  ]}
                  footer={<MeyButton size="sm">Continue</MeyButton>}
                />
              </div>
            </Fixture>
            <Fixture name="MeyDatePicker + MeyCalendarPicker (interactive)">
              <DateDemo />
            </Fixture>
            <Fixture name="MeyKbd + MeyKbdSequence">
              <div className="flex items-center gap-3 text-sm">
                <MeyKbd>Esc</MeyKbd>
                <MeyKbdSequence keys="Ctrl+Shift+P" />
              </div>
            </Fixture>
          </Section>

          <Section title="Surfaces" id="surfaces">
            <div className="grid gap-5 md:grid-cols-2">
              <Fixture name="MeyCard">
                <MeyCard className="p-4">
                  <p className="text-sm">Card surface fixture — resting voice.</p>
                </MeyCard>
              </Fixture>
              <Fixture name="MeyCard flow">
                <MeyCard flow className="p-4">
                  <p className="text-sm">Animated border fixture (flow).</p>
                </MeyCard>
              </Fixture>
              <Fixture name="MeyActionCard">
                <div className="grid gap-3">
                  <MeyActionCard
                    element="sun"
                    selected
                    eye={<MeyEye element="water" size={44} crop label="Water eye" />}
                    kicker="Mon 14 Dec"
                    title="Selected — eye, kicker, actions"
                    actions={
                      <>
                        <MeyActionButton element="sun" color="water" icon="pencil" label="Edit fixture" size="sm" />
                        <MeyActionButton element="sun" color="cross" icon="x" label="Delete fixture" size="sm" />
                      </>
                    }
                  />
                  <MeyActionCard element="sun" title="Resting — title only, eye and kicker disabled" />
                  <MeyActionCard
                    element="sun"
                    eye={<MeyEye element="sky" size={44} crop label="Sky eye" />}
                    title="Resting — eye, no kicker"
                    actions={<MeyActionButton element="sun" color="cross" icon="x" label="Delete fixture" size="sm" />}
                  />
                </div>
              </Fixture>
              <Fixture name="MeyMasterDetailLayout">
                <MeyMasterDetailLayout
                  className="[--mey-master-detail-height:20rem]"
                  listLabel="Journal"
                  detailLabel="Entry"
                  list={
                    <div className="grid gap-3">
                      <MeyActionCard
                        element="sun"
                        selected
                        kicker="Mon 14 Dec"
                        title="Fixture entry one"
                        actions={<MeyActionButton element="sun" color="cross" icon="x" label="Delete fixture" size="sm" />}
                      />
                      <MeyActionCard element="sun" title="Fixture entry two" />
                    </div>
                  }
                  detail={
                    <MeyCard element="sun" className="p-4">
                      <p className="font-heading text-xl font-bold">Fixture entry one</p>
                      <p className="text-sm">Detail pane — cards list left at desktop width, panes split on mobile.</p>
                    </MeyCard>
                  }
                />
              </Fixture>
              <Fixture name="MeyTablet">
                <MeyTablet>
                  <p className="text-sm">Tablet plate fixture.</p>
                </MeyTablet>
              </Fixture>
              <Fixture name="MeyGlyphCard">
                <MeyGlyphCard label="Fixture">
                  <p className="text-sm">Glyph card body.</p>
                </MeyGlyphCard>
              </Fixture>
            </div>
            <Fixture name="MeyTable">
              <MeyTable
                caption="Fixture table"
                columns={[
                  { key: "name", label: "Name" },
                  { key: "state", label: "State" },
                ]}
                rows={[
                  { name: "alpha", state: "Ready" },
                  { name: "beta", state: "Queued" },
                ]}
              />
            </Fixture>
            <Fixture name="MeyDialog (interactive)">
              <DialogDemo />
            </Fixture>
            <Fixture name="MeyDivider + MeyVerdict (interactive)">
              <div className="flex max-w-md flex-col gap-4">
                <MeyDivider />
                <VerdictDemo />
              </div>
            </Fixture>
            <Fixture name="MeyEditableList (interactive)">
              <div className="max-w-md">
                <EditableListDemo />
              </div>
            </Fixture>
            <Fixture name="MeyCountdown">
              <MeyCountdown target={Date.now() + 2 * 60 * 60 * 1000} label="Fixture countdown" />
            </Fixture>
            <Fixture name="MeyPageHeader">
              <MeyPageHeader
                kicker="Fixture kicker"
                title="Page header fixture"
                description={<p>Header block pattern used across apps.</p>}
                actions={<MeyButton size="sm">Action</MeyButton>}
              />
            </Fixture>
          </Section>

          <Section title="Nav & identity" id="nav">
            <Fixture name="MeyNav">
              <MeyNav
                sticky={false}
                items={[
                  { label: "Watch", href: "#watch" },
                  { label: "Drills", href: "#drills" },
                  { label: "Signals", href: "#signals" },
                ]}
                activeHref="#watch"
                rightSlot={<MeyButton size="sm">Join</MeyButton>}
              />
            </Fixture>
            <Fixture name="MeyAxialNav (interactive)">
              <AxialDemo />
            </Fixture>
            <Fixture name="MeyRailNav (fixed rail — renders at viewport edge)">
              <MeyRailNav
                items={[
                  { label: "Sun", href: "#rail-sun", element: "sun" },
                  { label: "Fire", href: "#rail-fire", element: "fire" },
                  { label: "Air", href: "#rail-air", element: "air" },
                ]}
              />
              <p className="text-sm opacity-70">Look at the left viewport edge.</p>
            </Fixture>
            <Fixture name="MeyDockNav (fixed dock — renders at viewport bottom)">
              <MeyDockNav
                items={[
                  { label: "Sun", href: "#dock-sun", element: "sun" },
                  { label: "Fire", href: "#dock-fire", element: "fire" },
                ]}
              />
              <p className="text-sm opacity-70">Look at the bottom viewport edge.</p>
            </Fixture>
            <Fixture name="MeyWordmark / MeyHeroWordmark / MeyTitle">
              <div className="flex flex-col gap-3">
                <MeyWordmark name="Fixture" />
                <MeyHeroWordmark name="Fixture" />
                <MeyTitle element="sun" />
                <p>
                  <MeyInlineWordmark text="Inline tokens: MeyVanguard and MeyAvatar rise in running copy." />
                </p>
              </div>
            </Fixture>
            <Fixture name="MeyEye + MeyGlyph + MeyEyeTag">
              <div className="flex flex-wrap items-center gap-5">
                <MeyEye element="sun" size={72} />
                <MeyEye element="fire" size={72} />
                <MeyGlyph element="water" size={48} />
                <MeyEyeTag>Fixture tag</MeyEyeTag>
              </div>
            </Fixture>
            <Fixture name="MeyEyePicker (interactive)">
              <MeyEyePicker eyes={["sun", "fire", "air", "water"]} defaultValue={["sun"]} />
            </Fixture>
            <Fixture name="MeyShrineEyePicker">
              <MeyShrineEyePicker eyes={["sun", "fire", "air", "water"]} value="sun" />
            </Fixture>
            <Fixture name="MeyGlyphFrieze + MeyCultName + MeyCryptoName">
              <div className="flex flex-col gap-3">
                <MeyGlyphFrieze count={6} size={26} />
                <MeyCultName name="Fixture" color="#ff4400" />
                <MeyCryptoName crypto="fixture" color="#0070f3" />
              </div>
            </Fixture>
            <Fixture name="MeyIcon set (sample)">
              <div className="flex flex-wrap gap-3">
                {(["files", "search", "sourceControl", "run", "extensions", "gear", "bell", "branch", "folder", "layoutLeft", "layoutBottom"] as const).map((n) => (
                  <span key={n} className="flex flex-col items-center gap-1 text-[10px] opacity-80">
                    <MeyIcon name={n} size={20} />
                    {n}
                  </span>
                ))}
              </div>
            </Fixture>
          </Section>

          <Section title="Patterns & chat" id="patterns">
            <Fixture name="MeyLandingHero">
              <MeyLandingHero
                title={<span>Fixture hero</span>}
                subtitle={<span className="block">Hero pattern fixture line.</span>}
                actions={<MeyButton>Primary action</MeyButton>}
              />
            </Fixture>
            <Fixture name="MeyFABSection (fixed — viewport corner)">
              <MeyFABSection
                items={[
                  { id: "add", label: "Add fixture", icon: "plus" },
                  { id: "ok", label: "Confirm fixture", icon: "check" },
                ]}
              />
              <p className="text-sm opacity-70">Look at the viewport corner rail.</p>
            </Fixture>
            <Fixture name="Chat: MeyMessageBubble / MeyToolCallCard / MeySessionRow">
              <div className="flex max-w-md flex-col gap-3">
                <MeyMessageBubble voice="user">Fixture user message.</MeyMessageBubble>
                <MeyMessageBubble voice="assistant">Fixture assistant reply.</MeyMessageBubble>
                <MeyToolCallCard title="fixture_search" status="completed" brief="Fixture brief text." />
                <MeySessionRow title="Fixture session" meta="2m ago · workspace" active />
              </div>
            </Fixture>
            <Fixture name="Chat: MeyComposer / MeyPermissionCard / MeyBugTicket">
              <div className="flex max-w-md flex-col gap-3">
                <MeyComposer>
                  <MeyInput aria-label="Fixture composer" placeholder="Message fixture…" />
                </MeyComposer>
                <MeyPermissionCard label="Run fixture command" detail={<p>Fixture detail payload.</p>} />
                <MeyBugTicket id="bug-fixture" title="Fixture bug" details="Fixture details line." />
              </div>
            </Fixture>
            <Fixture name="MeyMiniMandala">
              <MeyMiniMandala
                title="Fixture mandala"
                items={[
                  { element: "sun", tag: "Watch" },
                  { element: "fire", tag: "Drills" },
                  { element: "air", tag: "Signals" },
                  { element: "water", tag: "Crew" },
                ]}
              />
            </Fixture>
            <Fixture name="MeyMap + MeyMapLegend">
              <div className="grid gap-3 md:grid-cols-[1fr_220px]">
                <div className="h-[260px]">
                  <MeyMap points={MAP_POINTS} zones={MAP_ZONES} />
                </div>
                <MeyMapLegend points={MAP_POINTS} zones={MAP_ZONES} showDetail />
              </div>
            </Fixture>
            <Fixture name="MeyQR">
              <MeyQR url="https://meyent.com" size={120} />
            </Fixture>
            <Fixture name="MeyAxial + MeyAxialCards">
              <div className="flex flex-col gap-4">
                <MeyAxial origin="sun" />
                <div className="relative h-[340px]">
                  <MeyAxialCards origin="sun" renderCard={(element: MeyCoreElement) => <MeyGlyph element={element} fluid />} />
                </div>
              </div>
            </Fixture>
            <Fixture name="MeyAxialFloatingActionCarousel">
              <div className="relative flex h-[120px] items-end justify-center">
                <MeyAxialFloatingActionCarousel
                  origin="sun"
                  elements={["sun", "fire", "air", "water", "earth", "sky", "abyss"]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyPrintDeck (tile fixture)">
              <div className="h-[300px] overflow-hidden rounded-md border">
                <MeyPrintDeck cols={2} rows={1} artW={160} artH={220} bleed={0} labels={false}>
                  <div
                    style={{
                      width: "160mm",
                      height: "220mm",
                      background: "linear-gradient(160deg, #8883, #3334)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 28,
                    }}
                  >
                    Fixture artwork
                  </div>
                </MeyPrintDeck>
              </div>
            </Fixture>
          </Section>

          <Section title="Workbench & editor" id="workbench">
            <Fixture name="MeyEditorShell + MeyWorkbench (full frame)">
              <div className="h-[420px] overflow-hidden rounded-md border">
                <MeyEditorShell
                  statusbar={
                    <MeyStatusBar
                      left={<MeyStatusBarItem icon={<MeyIcon name="branch" size={14} />}>main</MeyStatusBarItem>}
                      right={<MeyStatusBarItem>Ln 1, Col 1</MeyStatusBarItem>}
                    />
                  }
                >
                  <MeyWorkbench
                    className="h-full"
                    left={{
                      title: "Explorer",
                      children: (
                        <MeyTreeView
                          items={[
                            { id: "src", label: "src", children: [{ id: "app", label: "fixture.tsx", badge: <span>M</span> }] },
                            { id: "pkg", label: "package.json" },
                          ]}
                          defaultExpanded={["src"]}
                        />
                      ),
                    }}
                    center={{
                      bare: true,
                      scroll: false,
                      children: <MeySourceView language="tsx" value={SOURCE_SAMPLE} label="Fixture source" className="h-full" />,
                    }}
                    bottom={{
                      title: "Problems",
                      children: (
                        <MeyConsole label="" rows={[{ id: "w1", severity: "warn", message: "Fixture warning.", source: "fixture.tsx:3" }]} />
                      ),
                    }}
                  />
                </MeyEditorShell>
              </div>
            </Fixture>
            <Fixture name="MeyPane (fill)">
              <div className="h-[160px]">
                <MeyPane fill title="Standalone pane">
                  <p className="p-3 text-sm">Pane body fixture.</p>
                </MeyPane>
              </div>
            </Fixture>
            <Fixture name="MeyOutline + MeyInspector">
              <div className="grid gap-4 md:grid-cols-2">
                <MeyOutline
                  items={[
                    { id: "a", label: "Fixture", children: [{ id: "b", label: "handler" }] },
                    { id: "c", label: "Config" },
                  ]}
                  defaultExpanded={["a"]}
                />
                <MeyInspector
                  title="Fixture inspector"
                  fields={[
                    { id: "name", label: "Name", type: "text", value: "fixture", group: "Identity" },
                    { id: "count", label: "Count", type: "number", value: 3, group: "Identity" },
                    { id: "mode", label: "Mode", type: "select", value: "auto", options: ["auto", "manual"], group: "Behavior" },
                    { id: "on", label: "Enabled", type: "boolean", value: true, group: "Behavior" },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyTreeView (badges + actions)">
              <MeyTreeView
                defaultExpanded={["src"]}
                items={[
                  {
                    id: "src",
                    label: "src",
                    actions: <span aria-hidden="true">•••</span>,
                    children: [
                      { id: "a", label: "fixture.tsx", badge: <span style={{ color: "#e2c08d" }}>M</span> },
                      { id: "b", label: "fresh.ts", badge: <span style={{ color: "#89d185" }}>A</span> },
                    ],
                  },
                ]}
              />
            </Fixture>
            <Fixture name="MeyGraphCanvas">
              <div className="h-[300px]">
                <MeyGraphCanvas
                  nodes={[
                    { id: "a", x: 120, y: 80, label: "Alpha" },
                    { id: "b", x: 340, y: 160, label: "Beta", sub: "child" },
                    { id: "c", x: 140, y: 260, label: "Gamma" },
                  ]}
                  edges={[
                    { id: "e1", from: "a", to: "b", label: "uses" },
                    { id: "e2", from: "a", to: "c" },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyViewport">
              <div className="h-[260px] overflow-hidden rounded-md border">
                <MeyViewport defaultTransform={{ x: 0, y: 0, scale: 1 }}>
                  <div className="rounded-md border p-3 text-sm" style={{ width: 180 }}>
                    Viewport content fixture — drag to pan.
                  </div>
                </MeyViewport>
              </div>
            </Fixture>
            <Fixture name="MeyActivityBar + MeyStatusBar">
              <div className="flex flex-col gap-3">
                <div className="h-[240px] w-[48px]">
                  <MeyActivityBar
                    value="scm"
                    items={[
                      { id: "files", label: "Explorer", icon: <MeyIcon name="files" size={24} /> },
                      { id: "scm", label: "Source Control", icon: <MeyIcon name="sourceControl" size={24} />, badge: 3 },
                      { id: "ext", label: "Extensions", icon: <MeyIcon name="extensions" size={24} /> },
                    ]}
                  />
                </div>
                <MeyStatusBar
                  left={<MeyStatusBarItem icon={<MeyIcon name="branch" size={14} />}>main*</MeyStatusBarItem>}
                  right={<MeyStatusBarItem>UTF-8</MeyStatusBarItem>}
                />
              </div>
            </Fixture>
            <Fixture name="MeyTitleBar + MeyBreadcrumb">
              <div className="flex flex-col gap-2">
                <MeyTitleBar
                  lead={<span className="text-sm opacity-70">Lead slot</span>}
                  center={<span className="text-sm opacity-70">Center slot</span>}
                  actions={<span className="text-sm opacity-70">Actions slot</span>}
                />
                <MeyBreadcrumb
                  items={[
                    { id: "src", label: "src" },
                    { id: "app", label: "fixture.tsx", icon: <MeyIcon name="files" size={14} /> },
                    { id: "sym", label: "Fixture" },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyEditorTabs (interactive)">
              <EditorTabsDemo />
            </Fixture>
            <Fixture name="MeySourceView + MeyMinimap">
              <div className="flex h-[240px]">
                <MeySourceView language="tsx" value={SOURCE_SAMPLE} label="Fixture source" className="min-w-0 flex-1" />
                <MeyMinimap content={SOURCE_SAMPLE} viewport={{ start: 0, end: 0.4 }} />
              </div>
            </Fixture>
            <Fixture name="MeyConsole">
              <div className="h-[150px]">
                <MeyConsole
                  rows={[
                    { id: "e", severity: "error", message: "Fixture error.", source: "fixture.tsx:9" },
                    { id: "w", severity: "warn", message: "Fixture warning." },
                    { id: "i", severity: "info", message: "Fixture info." },
                  ]}
                />
              </div>
            </Fixture>
            <Fixture name="MeyTerminal (interactive)">
              <TerminalDemo />
            </Fixture>
            <Fixture name="MeyQuickInput (interactive)">
              <QuickInputDemo />
            </Fixture>
            <Fixture name="MeySettingRow">
              <MeySettingRow label="Editor: Minimap" description="Show the code minimap.">
                <MeySwitch defaultChecked aria-label="Fixture setting" />
              </MeySettingRow>
            </Fixture>
          </Section>

          <Section title="Feedback & ambient" id="feedback">
            <Fixture name="MeySkeleton + MeySkeletonText">
              <div className="flex max-w-md flex-col gap-3">
                <MeySkeleton width="100%" height={72} />
                <MeySkeletonText lines={3} />
              </div>
            </Fixture>
            <Fixture name="MeyEmpty + MeyError">
              <div className="grid gap-4 md:grid-cols-2">
                <MeyEmpty title="Nothing fixture" description="Empty-state fixture line." />
                <MeyError error={new Error("Fixture failure")} title="Fixture error" />
              </div>
            </Fixture>
            <Fixture name="MeyToasts (interactive)">
              <ToastDemo />
            </Fixture>
            <Fixture name="MeyBackground (composite layers)">
              <div className="relative h-[160px] overflow-hidden rounded-md border">
                <MeyBackground layers={["aurora", "grid", "grain"]} contained />
                <p className="absolute inset-0 grid place-items-center text-sm">Background layers fixture</p>
              </div>
            </Fixture>
            <Fixture name="MeyOgCard (1200×630, scaled)">
              <div className="h-[315px] w-[600px] max-w-full overflow-hidden rounded-md border">
                <div style={{ width: 1200, height: 630, transform: "scale(0.5)", transformOrigin: "top left" }}>
                  <MeyOgCard
                    title="Fixture title"
                    subtitle="Social card fixture — colors are explicit props (pull them from your pack)."
                    eyebrow="MeyMatrix"
                    element="sun"
                  />
                </div>
              </div>
            </Fixture>
            <Fixture name="MeyScrollbar (mount-gated)">
              <p className="max-w-2xl text-sm opacity-80">
                The comic scrollbar stylesheet applies only while <code>&lt;MeyScrollbar /&gt;</code> is
                mounted (html:has(marker) gate). This showcase does not mount it, so native bars
                show here by design — mount it in an app shell to see the themed bars.
              </p>
            </Fixture>
            <Fixture name="MeyShell (frame — not rendered inline)">
              <p className="max-w-2xl text-sm opacity-80">
                MeyShell is the app frame itself (providers + nav/main/footer landmarks); this page
                runs under MeyTheme instead. See any real app AppShell for the shell in situ.
              </p>
            </Fixture>
          </Section>
        </div>

      <footer className="mt-12 border-t pt-4 text-xs opacity-60">
        Theme-check fixture — generic kit surfaces only. Panes with fixed positioning (rail/dock/FAB)
        render at the viewport edges authentically.
      </footer>
    </div>
    </main>
    </MeyTheme>
  );
}
