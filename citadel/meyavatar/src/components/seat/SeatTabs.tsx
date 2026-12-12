/**
 * The seat tab strips — one sun-origin MeyMandalaTabs per axial seat page
 * (every seat but sun, which already is a mandala on its own), each with
 * the minimal options its content has so far. Way origin is reserved for
 * a future twelve-option seat. EnlightenTabs carries the sky seat.
 */
import SeatMandalaTabs from "./SeatMandalaTabs";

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

/** Manifest (abyss seat) — its single placeholder shelf, on the abyss eye. */
export function ManifestTabs() {
  return (
    <SeatMandalaTabs
      label="Manifest shelves"
      selectorHref="/manifest"
      tabs={[{ value: "manifest", element: "abyss", label: "Manifest", href: "/manifest/manifest" }]}
    />
  );
}

/** Evolve (earth seat) — Tools on the earth eye, Skills on the sun eye. */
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
