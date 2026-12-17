/**
 * SITE — canonical MeyCitadel names, URLs and copy anchors. One place so
 * metadata, the manifest and the PWA config never disagree.
 */
export const SITE = {
  name: "MeyCitadel",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Citadel",
  url: "https://meycitadel.meyempire.com",
  title: "MeyCitadel — Superhero Sanctuaries",
  tagline: "Superhero Sanctuaries",
  description:
    "MeyCitadel is the air enterprise (Layer: Renewal): superhero sanctuaries and retreats. The first sanctuary stands in Cape Town — no signal in the rooms, superhero spiritual training as the daily work, and cannabis in the house for adult guests. Bookings, programmes, journal, memberships and the house ledger live here.",
  locale: "en_ZA",
} as const;

/**
 * The seven seats — one per direction eye. Air enthrones (the brand's own
 * eye sits at the centre of the axial row). Sun is Today, the house board.
 */
export const SEATS = {
  sun: { href: "/today", label: "Today" },
  fire: { href: "/practice", label: "Practice" },
  air: { href: "/call", label: "Call" },
  water: { href: "/journal", label: "Journal" },
  earth: { href: "/rooms", label: "Rooms" },
  sky: { href: "/membership", label: "Membership" },
  abyss: { href: "/ledger", label: "Ledger" },
} as const;

export type SeatElement = keyof typeof SEATS;

/** Guarded seat prefixes — keep in sync: src/proxy.ts + lib/pwa.ts. */
export const GUARDED_PREFIXES = [
  "/dashboard",
  "/today",
  "/practice",
  "/call",
  "/journal",
  "/rooms",
  "/membership",
  "/ledger",
  "/house-menu",
] as const;

/** The founding pitch (meygateway enterprises.ts, air entry). */
export const FOUNDING_PITCH =
  "You cannot hear the call while every notification is screaming your name. MeyCitadel gives you a room with no signal and a practice that makes the old self loosen its grip. The first sanctuary opens in Cape Town. Cannabis is in the house. Superhero spiritual training is the daily work. Go quiet. Come back as someone who can actually answer.";
