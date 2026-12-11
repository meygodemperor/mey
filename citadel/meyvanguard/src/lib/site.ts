/**
 * SITE — canonical names, URLs and the seven axial seats. One place, so
 * metadata, the manifest, the PWA config and the nav never disagree.
 *
 * The seats are the seven directions: one page under each eye, the open
 * page's eye enthroned in the middle of the eye row. Order follows the
 * live bar — sun, earth, sky around the abyss sword, then water, air,
 * fire — via MeyAxialNav's explicit `order`.
 */
import type { MeyCoreElement, MeyElement } from "@meymatrix/ui";

export const SITE = {
  name: "MeyVanguard",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Vanguard",
  url: "https://meyvanguard.meyempire.com",
  title: "MeyVanguard — Building the Awakening.",
  tagline: "Awaken. Overcome. Transcend.",
  description:
    "MeyVanguard — the machine that gives power back. Liquid democracy, community-owned utilities and open budgets, ward by ward. Power to the People, by its Heroes.",
  locale: "en_ZA",
} as const;

/** One seat of the axial nav: an element eye, a page label, a route. */
export interface VanguardSeat {
  element: MeyElement;
  label: string;
  href: string;
  /** Direction word, shown as page eyebrow. */
  direction: string;
  /** The landing section anchor this direction expands. */
  anchor: string;
}

export const SEATS: Record<string, VanguardSeat> = {
  sun: { element: "sun", label: "Hero", href: "/hero", direction: "Sun", anchor: "#hero" },
  earth: { element: "earth", label: "Agency", href: "/agency", direction: "Earth", anchor: "#agency" },
  sky: { element: "sky", label: "Council", href: "/council", direction: "Sky", anchor: "#council" },
  abyss: { element: "abyss", label: "Sword", href: "/sword", direction: "Abyss", anchor: "#sword" },
  water: { element: "water", label: "Alliance", href: "/alliance", direction: "Water", anchor: "#alliance" },
  air: { element: "air", label: "Call", href: "/call", direction: "Air", anchor: "#call" },
  fire: { element: "fire", label: "Academy", href: "/academy", direction: "Fire", anchor: "#academy" },
};

export const SEAT_LIST: VanguardSeat[] = Object.values(SEATS);

/** Explicit base row for MeyAxialNav — the live bar's seating. */
export const NAV_ORDER: MeyCoreElement[] = ["sun", "earth", "sky", "abyss", "water", "air", "fire"];

/** hrefs + labels maps for MeyAxialNav, derived from the seats. */
export const NAV_HREFS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.href])) as Partial<
  Record<MeyElement, string>
>;
export const NAV_LABELS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.label])) as Partial<
  Record<MeyElement, string>
>;

/** The seat whose page is open at a pathname (prefix match, `/` exact;
 *  `/sword` and the founding documents stay enthroned on the abyss). */
export function seatForPath(pathname: string): VanguardSeat {
  if (pathname === "/" || pathname.startsWith("/sword") || pathname === "/constitution" || pathname === "/roadmap") {
    return SEATS.abyss;
  }
  const hit = [...SEAT_LIST].reverse().find((s) => {
    if (s.href === "/") return false;
    return pathname === s.href || pathname.startsWith(`${s.href}/`);
  });
  return hit ?? SEATS.abyss;
}

/** Is this href the open page? The sword holds home, /sword and the
 *  founding documents; every other seat prefix-matches its page. */
export function isSeatActive(href: string, pathname: string): boolean {
  if (href === "/sword") return pathname === "/" || pathname.startsWith("/sword") || pathname === "/constitution" || pathname === "/roadmap";
  return pathname === href || pathname.startsWith(`${href}/`);
}
