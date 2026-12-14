/**
 * SITE — canonical names, URLs and the axial seats. One place, so
 * metadata, the manifest, the PWA config and the nav never disagree.
 *
 * MeyFoundry is the earth (Haven) seat: the bar is voiced earth and the
 * earth eye stays enthroned centre. `/forge` is the creator page — the
 * earth seat's target; it is never the theme pack's name (the pack is
 * `earth`, the earth element pack).
 */
export const SITE = {
  name: "MeyFoundry",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Foundry",
  url: "https://meyfoundry.meyempire.com",
  email: "hello@meyfoundry.meyempire.com",
  title: "MeyFoundry — design your hero",
  tagline: "Ons kan enigiets forge.",
  description:
    "MeyFoundry is the costume forge: build your superhero in 3D, piece by piece — suit, cape, mask, belt — in the browser, on any device.",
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
  /** Absent href = select-only eye (Avatar fire precedent) — still in the row. */
  href?: string;
}

/**
 * The seven axial seats. Only sun (home) and earth (the forge) link in v1;
 * the other five stay select-only until their pages land. All seven are
 * always present — never subset the origin row.
 */
export const SEATS: Record<SeatElement, Seat> = {
  sun: { label: "Home", href: "/" },
  fire: { label: "Academy" },
  air: { label: "Call" },
  water: { label: "Syndicate" },
  earth: { label: "Forge", href: "/forge" },
  sky: { label: "Council" },
  abyss: { label: "Sword" },
};

/** Base row order (sun origin) — earth swaps to centre when enthroned. */
export const NAV_ORDER: SeatElement[] = [
  "abyss",
  "earth",
  "fire",
  "sun",
  "water",
  "air",
  "sky",
];

export function seatForPath(pathname: string): SeatElement {
  if (pathname === SEATS.earth.href || pathname.startsWith(`${SEATS.earth.href}/`)) {
    return "earth";
  }
  if (pathname === SEATS.sun.href) return "sun";
  return "earth";
}

export function isSeatActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
