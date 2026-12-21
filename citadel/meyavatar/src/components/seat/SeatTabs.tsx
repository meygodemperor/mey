/**
 * The seat tab strips — one sun-origin MeyMandalaTabs per axial seat page
 * (every seat but sun, which already is a mandala on its own), each with
 * the minimal options its content has so far. Way origin is reserved for
 * a future twelve-option seat. EnlightenTabs carries the sky seat.
 */
import SeatMandalaTabs from "./SeatMandalaTabs";

/** The top-level section pages in ring order — the tab select's
 * left/right arrows cycle through these (Transcend is the origin). */
export const TOP_LEVEL_SECTIONS = [
  { label: "Enlighten", href: "/enlighten" },
  { label: "Citadel", href: "/citadel" },
  { label: "Quests", href: "/quests" },
  { label: "Manifest", href: "/manifest" },
  { label: "Evolve", href: "/evolve" },
  { label: "Transcend", href: "/transcend" },
] as const;

export function topLevelNeighbors(href: string) {
  const i = TOP_LEVEL_SECTIONS.findIndex((s) => s.href === href);
  if (i < 0) return {};
  const n = TOP_LEVEL_SECTIONS.length;
  const prev = TOP_LEVEL_SECTIONS[(i - 1 + n) % n];
  const next = TOP_LEVEL_SECTIONS[(i + 1) % n];
  return {
    prev: { label: prev.label, href: prev.href },
    next: { label: next.label, href: next.href },
  };
}

/** Citadel (air seat) — History on the abyss eye, Calendar on the air eye. */
export function CitadelTabs() {
  return (
    <SeatMandalaTabs
      label="Citadel shelves"
      selectorHref="/citadel"
      tabs={[
        { value: "history", element: "abyss", label: "History", href: "/citadel/history" },
        { value: "calendar", element: "air", label: "Calendar", href: "/citadel/calendar" },
      ]}
    />
  );
}

/**
 * Manifest (earth seat) — the seven making-stage seats of the sun axial
 * (owner law, 2026-12-21): Prototype · Optimise · Tools · Style · Manifest ·
 * Plan · Debug. Only Tools (abyss) has content so far — the manifestation
 * recipes shelf; the rest are blank seats until their work lands. Plan is
 * the home for manifest work that isn't a recipe.
 */
export const MANIFEST_STAGE_TABS = [
  { value: "prototype", element: "sun", label: "Prototype", href: "/manifest/prototype" },
  { value: "optimise", element: "sky", label: "Optimise", href: "/manifest/optimise" },
  { value: "tools", element: "abyss", label: "Tools", href: "/manifest/manifest" },
  { value: "style", element: "fire", label: "Style", href: "/manifest/style" },
  { value: "manifest", element: "earth", label: "Manifest", href: "/manifest/build" },
  { value: "plan", element: "water", label: "Plan", href: "/manifest/plan" },
  { value: "debug", element: "air", label: "Debug", href: "/manifest/debug" },
] as const;

/** Ring neighbours of a manifest stage by href — prev/next arrows derive
 * from the stage list, never hand-wired per page. */
export function manifestStageNeighbors(href: string) {
  const i = MANIFEST_STAGE_TABS.findIndex((t) => t.href === href);
  if (i < 0) return {};
  const n = MANIFEST_STAGE_TABS.length;
  const prev = MANIFEST_STAGE_TABS[(i - 1 + n) % n];
  const next = MANIFEST_STAGE_TABS[(i + 1) % n];
  return {
    prev: { label: prev.label, href: prev.href },
    next: { label: next.label, href: next.href },
  };
}

export function ManifestTabs() {
  return (
    <SeatMandalaTabs label="Manifest shelves" selectorHref="/manifest" tabs={[...MANIFEST_STAGE_TABS]} />
  );
}

/** Evolve (abyss seat) — Tools on the earth eye, Skills on the sun eye. */
export function EvolveTabs() {
  return (
    <SeatMandalaTabs
      label="Evolve shelves"
      selectorHref="/evolve"
      tabs={[
        { value: "tools", element: "earth", label: "Tools", href: "/evolve/tools" },
        { value: "skills", element: "sun", label: "Skills", href: "/evolve/skills" },
      ]}
    />
  );
}

/** Quests (water seat) — its single placeholder shelf, on the water eye. */
export function QuestsTabs() {
  return (
    <SeatMandalaTabs
      label="Quests shelves"
      selectorHref="/quests"
      tabs={[{ value: "quests", element: "water", label: "Quests", href: "/quests/quests" }]}
    />
  );
}
