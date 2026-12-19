/**
 * SITE — canonical names and URLs. One place so metadata, the manifest and
 * the PWA config never disagree.
 *
 * MeyMatrix is the shadow enterprise (Layer: Integration): the VR
 * training OS around the headset — programmes, imported sessions,
 * derived skills, and a practice log where failure costs nothing.
 * The app directory is `meymatrix/app/` — inside the kit folder,
 * alongside the kit packages it consumes (moved from the old
 * `meymatrix-web/` sibling, 2026-12-19); the package scope stays
 * `@meymatrixweb/app` (the generator slug), dev slug `matrixweb`,
 * serving on meymatrix.meyempire.com.
 */
import type { MeyElement } from "@meymatrix/ui";

export const SITE = {
  name: "MeyMatrix",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Matrix",
  url: "https://meymatrix.meyempire.com",
  title: "MeyMatrix — superhero VR training",
  tagline: "Failure costs nothing. Repetition builds the hero.",
  description:
    "MeyMatrix is the training OS around the headset: starter VR programmes with stages, session imports from headset exports, skill levels derived from your own runs, and a practice log where failure costs nothing.",
  locale: "en_ZA",
} as const;

/** One seat of the axial nav: an eye, a page label, a route. */
export interface MatrixSeat {
  element: MeyElement;
  label: string;
  href: string;
  /** Direction word, shown as page eyebrow. */
  direction: string;
}

/**
 * The seven seats ride the LIGHTNING axial row — the kit row that
 * seats shadow. The home board wears shadow, so on `/` the shadow
 * eye is enthroned in the centre of the row; each open seat swaps
 * its own eye to the centre in turn.
 */
export const SEATS: Record<string, MatrixSeat> = {
  abyss: { element: "abyss", label: "Practice", href: "/practice", direction: "Abyss" },
  cross: { element: "cross", label: "Import", href: "/import", direction: "Cross" },
  wheel: { element: "wheel", label: "Programmes", href: "/programmes", direction: "Wheel" },
  lightning: { element: "lightning", label: "Skills", href: "/skills", direction: "Lightning" },
  tree: { element: "tree", label: "Scenarios", href: "/scenarios", direction: "Tree" },
  shadow: { element: "shadow", label: "Board", href: "/", direction: "Shadow" },
  sky: { element: "sky", label: "Fleet", href: "/fleet", direction: "Sky" },
};

export const SEAT_LIST: MatrixSeat[] = Object.values(SEATS);

/** hrefs + labels maps for MeyAxialNav, derived from the seats. */
export const NAV_HREFS = Object.fromEntries(
  SEAT_LIST.map((s) => [s.element, s.href]),
) as Partial<Record<MeyElement, string>>;
export const NAV_LABELS = Object.fromEntries(
  SEAT_LIST.map((s) => [s.element, s.label]),
) as Partial<Record<MeyElement, string>>;

/** The seat whose page is open at a pathname (prefix match, `/` exact). */
export function seatForPath(pathname: string): MatrixSeat {
  const hit = [...SEAT_LIST]
    .filter((s) => s.href !== "/")
    .reverse()
    .find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
  if (hit) return hit;
  return SEATS.shadow;
}

/** Seat routes behind login. Keep in sync with PROTECTED_PREFIXES in src/proxy.ts. */
export const GUARDED_PREFIXES = [
  "/dashboard",
  "/programmes",
  "/skills",
  "/practice",
  "/scenarios",
  "/assistant",
  "/fleet",
  "/import",
  "/settings",
];
