/**
 * SITE — canonical names, URLs and navigation. One place, so metadata,
 * JSON-LD, the nav, the footer and the QR all agree.
 */
export const SITE = {
  name: "MeyAvatar",
  /** The wordmark splits: `Mey` is fixed, this is the mark. */
  mark: "Avatar",
  url: "https://meyavatar.meyempire.com",
  email: "avatar@meyempire.com",
  title: "MeyAvatar — superhero festival, Bellville",
  tagline: "Play like a hero. Become one.",
  description:
    "A superhero festival in Bellville. Cosplay, card games, comics, food and talks on the last Saturday of every month. Saturday 30 January 2027, 10:00 to 18:00.",
  locale: "en_ZA",
  enterprise: "MeyAvatar is part of Mey Empire.",
} as const;

/**
 * The axial seats with pages. The sun holds the gateway; the other four are
 * placeholders until their stages land. Fire and air stay select-only.
 */
export const SUN_SEAT = {
  label: "Transcend",
  href: "/transcend",
} as const;

export const SEATS = {
  sun: SUN_SEAT,
  sky: { label: "Enlighten", href: "/enlighten" },
  abyss: { label: "Manifest", href: "/manifest" },
  earth: { label: "Evolve", href: "/evolve" },
  water: { label: "Quests", href: "/quests" },
  air: { label: "Citadel", href: "/citadel" },
} as const;
