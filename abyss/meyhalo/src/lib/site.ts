/**
 * SITE — canonical names, URLs and the seven axial seats. One place, so
 * metadata, the manifest, the PWA config and the nav never disagree.
 *
 * The seats follow the seven directions: one page under each eye, the
 * current page enthroned in the middle of the eye row.
 */
import type { MeyElement } from "@meymatrix/ui";

export const SITE = {
  name: "MeyHalo",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Halo",
  url: "https://meyhalo.meyempire.com",
  title: "MeyHalo — the Sable Coast signal watch",
  tagline: "Keep the light honest.",
  description:
    "MeyHalo is a fictional coastal signal-watch club: volunteers who staff little lighthouses and lookouts along the Sable Coast, keep the signal lamps lit, run drills, and coordinate relief when storms hit.",
  locale: "en_ZA",
} as const;

/** One seat of the axial nav: an element eye, a page label, a route. */
export interface HaloSeat {
  element: MeyElement;
  label: string;
  href: string;
  /** Direction word, shown as page eyebrow. */
  direction: string;
}

export const SEATS: Record<string, HaloSeat> = {
  sun: { element: "sun", label: "Watch", href: "/", direction: "Sun" },
  fire: { element: "fire", label: "Drills", href: "/drills", direction: "Fire" },
  air: { element: "air", label: "Signals", href: "/signals", direction: "Air" },
  water: { element: "water", label: "Crew", href: "/crew", direction: "Water" },
  earth: { element: "earth", label: "Stations", href: "/stations", direction: "Earth" },
  sky: { element: "sky", label: "Council", href: "/council", direction: "Sky" },
  abyss: { element: "abyss", label: "Campaigns", href: "/campaigns", direction: "Abyss" },
};

export const SEAT_LIST: HaloSeat[] = Object.values(SEATS);

/** hrefs + labels maps for MeyAxialNav, derived from the seats. */
export const NAV_HREFS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.href])) as Partial<
  Record<MeyElement, string>
>;
export const NAV_LABELS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.label])) as Partial<
  Record<MeyElement, string>
>;

/** The seat whose page is open at a pathname (prefix match, `/` exact). */
export function seatForPath(pathname: string): HaloSeat {
  const hit = [...SEAT_LIST].reverse().find((s) => {
    if (s.href === "/") return pathname === "/";
    return pathname === s.href || pathname.startsWith(`${s.href}/`);
  });
  return hit ?? SEATS.sun;
}
