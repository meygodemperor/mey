/**
 * SITE — canonical names and URLs. One place so metadata, the manifest,
 * the PWA config and the nav never disagree.
 */
export const SITE = {
  name: "MeyAtlas",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Atlas",
  url: "https://meyatlas.meyempire.com",
  title: "MeyAtlas — chart your bearing, log every landfall",
  tagline: "Chart your bearing. Log every landfall.",
  description:
    "MeyAtlas is a Mey expedition planner: lay real pins on a timeline, read live weather over each stop, keep the budget in one currency and convert it at the day's rate, and carry the whole chart offline. Trips stream live between open sessions.",
  locale: "en_ZA",
} as const;

export interface AtlasNavItem {
  href: string;
  label: string;
  /** Mono coordinate-style eyebrow shown in the footer chart. */
  bearing: string;
}

export const NAV_ITEMS: AtlasNavItem[] = [
  { href: "/", label: "Chart", bearing: "000° HOME" },
  { href: "/trips", label: "Trips", bearing: "090° EXPEDITIONS" },
  { href: "/explore", label: "Explore", bearing: "180° COUNTRIES" },
  { href: "/settings", label: "Settings", bearing: "270° HELM" },
];
