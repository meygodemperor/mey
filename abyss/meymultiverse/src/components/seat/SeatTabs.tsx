/** Per-seat mandala tab definitions — every seat carries pickers. */
import SeatMandalaTabs, { type SeatMandalaTabDef } from "./SeatMandalaTabs";

export type SeatKey = "hero" | "academy" | "call" | "syndicate" | "haven" | "council" | "sword";

const SEATS: Record<SeatKey, { label: string; selectorHref: string; tabs: SeatMandalaTabDef[] }> = {
  hero: {
    label: "Hero studio plates",
    selectorHref: "/hero",
    tabs: [
      { value: "sheet", element: "sun", label: "Sheet", href: "/hero/sheet" },
      { value: "powers", element: "fire", label: "Powers", href: "/hero/powers" },
      { value: "people", element: "water", label: "People", href: "/hero/people" },
    ],
  },
  academy: {
    label: "Academy plates",
    selectorHref: "/academy",
    tabs: [
      { value: "menu", element: "fire", label: "Power Menu", href: "/academy/menu" },
      { value: "pool", element: "sun", label: "Points Pool", href: "/academy/pool" },
    ],
  },
  call: {
    label: "Call plates",
    selectorHref: "/call",
    tabs: [
      { value: "members", element: "air", label: "Members", href: "/call/members" },
      { value: "activity", element: "sky", label: "Activity", href: "/call/activity" },
    ],
  },
  syndicate: {
    label: "Syndicate plates",
    selectorHref: "/syndicate",
    tabs: [
      { value: "bible", element: "water", label: "Bible", href: "/syndicate/bible" },
      { value: "graph", element: "earth", label: "Graph", href: "/syndicate/graph" },
      { value: "search", element: "sun", label: "Search", href: "/syndicate/search" },
    ],
  },
  haven: {
    label: "Haven plates",
    selectorHref: "/haven",
    tabs: [
      { value: "planes", element: "earth", label: "Planes", href: "/haven/planes" },
      { value: "atlas", element: "sky", label: "Atlas", href: "/haven/atlas" },
    ],
  },
  council: {
    label: "Council plates",
    selectorHref: "/council",
    tabs: [
      { value: "calendar", element: "sky", label: "Calendar", href: "/council/calendar" },
      { value: "timeline", element: "sun", label: "Timeline", href: "/council/timeline" },
      { value: "checker", element: "abyss", label: "Checker", href: "/council/checker" },
    ],
  },
  sword: {
    label: "Sword plates",
    selectorHref: "/sword",
    tabs: [
      { value: "cards", element: "abyss", label: "Cards", href: "/sword/cards" },
      { value: "issues", element: "sun", label: "Issues", href: "/sword/issues" },
      { value: "exports", element: "sky", label: "Exports", href: "/sword/exports" },
    ],
  },
};

export default function SeatTabs({ seat }: { seat: SeatKey }) {
  const def = SEATS[seat];
  return <SeatMandalaTabs label={def.label} tabs={def.tabs} selectorHref={def.selectorHref} />;
}
