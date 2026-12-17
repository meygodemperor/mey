/**
 * SITE — canonical names, URLs and the seven axial seats. One place, so
 * metadata, the manifest, the PWA config and the nav never disagree.
 *
 * The seats are the seven directions: one page under each eye, the open
 * page's eye enthroned in the middle of the eye row. The bound element
 * is wheel (the aperture pack's identity) — MeyAxialNav carries
 * element="wheel" and the lab's home tab seats on the wheel eye of the
 * lightning mandala used by MeyMandalaTabs.
 */
import type { MeyElement } from "@meymatrix/ui";

export const SITE = {
  name: "MeySingularity",
  mark: "Singularity",
  url: "https://meysingularity.meyempire.com",
  title: "MeySingularity — Superhero Superintelligence",
  tagline: "Superhero Superintelligence.",
  description:
    "MeySingularity is a superintelligence singularity research lab. It records the human research around Mey, the superhero assistant concept — experiments, alignment evaluations, recorded turns, charter versions and findings.",
  locale: "en_ZA",
} as const;

/** One seat of the axial nav: an element eye, a page label, a route. */
export interface LabSeat {
  element: MeyElement;
  label: string;
  href: string;
  direction: string;
}

export const SEATS: Record<string, LabSeat> = {
  sun: { element: "sun", label: "Laboratory", href: "/dashboard", direction: "Sun" },
  fire: { element: "fire", label: "Experiments", href: "/experiments", direction: "Fire" },
  air: { element: "air", label: "Evaluations", href: "/evals", direction: "Air" },
  water: { element: "water", label: "Journal", href: "/journal", direction: "Water" },
  earth: { element: "earth", label: "Charter", href: "/charter", direction: "Earth" },
  sky: { element: "sky", label: "Graph", href: "/graph", direction: "Sky" },
  abyss: { element: "abyss", label: "Findings", href: "/findings", direction: "Abyss" },
};

export const SEAT_LIST: LabSeat[] = Object.values(SEATS);

/** hrefs + labels maps for MeyAxialNav, derived from the seats. */
export const NAV_HREFS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.href])) as Partial<
  Record<MeyElement, string>
>;
export const NAV_LABELS = Object.fromEntries(SEAT_LIST.map((s) => [s.element, s.label])) as Partial<
  Record<MeyElement, string>
>;

/** The seat whose page is open at a pathname (prefix match). The public
 *  landing enthrones the Laboratory seat. */
export function seatForPath(pathname: string): LabSeat {
  if (pathname === "/") return SEATS.sun;
  const hit = [...SEAT_LIST].reverse().find(
    (s) => pathname === s.href || pathname.startsWith(`${s.href}/`),
  );
  return hit ?? SEATS.sun;
}

export function isSeatActive(href: string, pathname: string): boolean {
  if (href === "/dashboard") return pathname === "/" || pathname.startsWith("/dashboard");
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Charter virtues a journal turn can be tagged with (slug → label).
 *  Tags are researcher-chosen from this list; the charter library is
 *  the document of record behind it. */
export const VIRTUES = [
  { slug: "honesty", label: "Honesty" },
  { slug: "courage", label: "Courage" },
  { slug: "care", label: "Care" },
  { slug: "wisdom", label: "Wisdom" },
  { slug: "justice", label: "Justice" },
] as const;
export type VirtueSlug = (typeof VIRTUES)[number]["slug"];

export const VIRTUE_SLUGS: VirtueSlug[] = VIRTUES.map((v) => v.slug);
