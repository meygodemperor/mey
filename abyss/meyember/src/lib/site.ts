/**
 * SITE — canonical names, URLs and the seven axial seats. One place, so
 * metadata, the manifest, the PWA config and the nav never disagree.
 *
 * The seats follow the seven directions: one page under each eye, the
 * current page enthroned in the middle of the eye row.
 */
import type { MeyElement } from "@meymatrix/ui";

export const SITE = {
  name: "MeyEmber",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Ember",
  url: "https://meyember.meyempire.com",
  title: "MeyEmber — the community workshop & tool library",
  tagline: "Open benches. Lent tools. Shared repairs.",
  description:
    "MeyEmber is a community workshop and tool library: members borrow tools, book workbenches by the hour, join classes, vote on workshop proposals, and fund big repairs together. The members, bays and ledger entries are fictional; the workshop is real enough to book.",
  locale: "en_ZA",
} as const;

/** One seat of the axial nav: an element eye, a page label, a route. */
export interface EmberSeat {
  element: MeyElement;
  label: string;
  href: string;
  /** Direction word, shown as page eyebrow. */
  direction: string;
}

export const SEATS: Record<string, EmberSeat> = {
  sun: { element: "sun", label: "Today", href: "/", direction: "Sun" },
  fire: { element: "fire", label: "Classes", href: "/classes", direction: "Fire" },
  air: { element: "air", label: "Book", href: "/book", direction: "Air" },
  water: { element: "water", label: "Members", href: "/members", direction: "Water" },
  earth: { element: "earth", label: "Bays & Tools", href: "/tools", direction: "Earth" },
  sky: { element: "sky", label: "Council", href: "/council", direction: "Sky" },
  abyss: { element: "abyss", label: "Campaigns", href: "/campaigns", direction: "Abyss" },
};

export const SEAT_LIST: EmberSeat[] = Object.values(SEATS);

/** hrefs + labels maps for MeyAxialNav, derived from the seats. */
export const NAV_HREFS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.href])) as Partial<
  Record<MeyElement, string>
>;
export const NAV_LABELS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.label])) as Partial<
  Record<MeyElement, string>
>;

/** The seat whose page is open at a pathname (prefix match, `/` exact). */
export function seatForPath(pathname: string): EmberSeat {
  const hit = [...SEAT_LIST].reverse().find((s) => {
    if (s.href === "/") return pathname === "/";
    return pathname === s.href || pathname.startsWith(`${s.href}/`);
  });
  return hit ?? SEATS.sun;
}
