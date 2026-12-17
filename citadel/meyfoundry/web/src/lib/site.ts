/**
 * SITE — canonical names, URLs and the axial seats. One place, so
 * metadata, the manifest, the PWA config and the nav never disagree.
 *
 * MeyFoundry is the earth (Haven) enterprise: Layer Equipment, mission
 * "Superhero Gadgets & Suits", vision superhero infrastructure & aid.
 * The earth eye stays enthroned centre in the axial row on every page
 * (the app's seat); the other six eyes link the factory's own pages.
 * The pack is `earth` — never a page name.
 */
export const SITE = {
  name: "MeyFoundry",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Foundry",
  url: "https://meyfoundry.meyempire.com",
  email: "hello@meyfoundry.meyempire.com",
  title: "MeyFoundry — Superhero Gadgets & Suits",
  tagline: "Set up the first fabrication factory.",
  description:
    "MeyFoundry is the superhero equipment factory: a gadget and suit catalogue, fabrication orders from design to delivery, a materials ledger, and hero loadouts — forged in the browser, on any device.",
  legend: "MeyFoundry is part of Mey Empire.",
  locale: "en_ZA",
} as const;

export type SeatElement =
  | "sun"
  | "fire"
  | "air"
  | "water"
  | "earth"
  | "sky"
  | "abyss";

export interface Seat {
  label: string;
  href: string;
}

/**
 * The seven axial seats, filled with this app's pages (all seven eyes
 * always present — eyes only in the row; account/mode controls live in
 * the footer surface). Earth is the enthroned centre eye.
 */
export const SEATS: Record<SeatElement, Seat> = {
  sun: { label: "Factory", href: "/" },
  fire: { label: "Workshop", href: "/orders" },
  air: { label: "Loadout", href: "/loadout" },
  water: { label: "Materials", href: "/materials" },
  earth: { label: "Catalogue", href: "/catalogue" },
  sky: { label: "Forge", href: "/forge" },
  abyss: { label: "Settings", href: "/settings" },
};

export function isSeatActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
