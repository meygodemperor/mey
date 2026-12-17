/**
 * SITE — canonical MeyAgency names, URLs and copy anchors. One place so
 * metadata, the manifest and the PWA config never disagree.
 */
export const SITE = {
  name: "MeyAgency",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Agency",
  url: "https://meyagency.meyempire.com",
  title: "MeyAgency — Build the quest. The hall plays it.",
  tagline: "Gamification of superhero activity",
  description:
    "MeyAgency is a quest-world agency: founders build quest worlds with places and objectives, heroes accept and prove quests, and everyone stakes in-app points on the outcome. Points are in-app only — no crypto, no cash value.",
  locale: "en_ZA",
} as const;

/**
 * The seven seats — one per direction eye. Sun is Agency HQ (the front
 * door); fire enthrones in the axial nav order. Labels double as the
 * nav flank text and the mandala seat-ritual tags.
 */
export const SEATS = {
  sun: { href: "/", label: "Agency HQ" },
  fire: { href: "/worlds", label: "Worlds" },
  air: { href: "/call", label: "Call" },
  water: { href: "/quests", label: "Quests" },
  earth: { href: "/places", label: "Places" },
  sky: { href: "/market", label: "Market" },
  abyss: { href: "/ledger", label: "Ledger" },
} as const;

export type SeatElement = keyof typeof SEATS;
