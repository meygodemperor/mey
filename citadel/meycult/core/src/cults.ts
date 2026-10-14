import type { MeyEyeBrand } from "@meygod/core";

/**
 * The seven-cult canon — one entry per cult. This is the source of truth
 * for the landing sections, the multi-eye nav, and the owner-tag mapping.
 * Lore will expand post-migration; structure is stable.
 */
export interface MeyCultCanon {
  /** Stable key. */
  id: string;
  /** Display name (full brand name, never abbreviated). */
  name: string;
  /** The cult's crypto. */
  crypto: string;
  /** Sigil geometry — the cult's brand icon AND its crypto mark. */
  eye: MeyEyeBrand;
  /** Eye accent color for glows and section theming. */
  color: string;
  /** Primary control + its route slug. */
  primary: { label: string; slug: string };
  /** Secondary control (sub-route or later). */
  secondary: { label: string };
  /** What the cult believes. */
  belief: string;
  /** Real-world inspiration. */
  based: string;
  /** Mythic culture. */
  culture: string;
  /** Quest types (to expand later). */
  quests: string;
  /** The verb — the moment this cult fires. */
  verb: string;
  /** One-line section blurb. */
  blurb: string;
}

export const MEY_CULTS: MeyCultCanon[] = [
  {
    id: "illuminati",
    name: "MeyIlluminati",
    crypto: "MeyFire",
    eye: "cult",
    color: "#FFE600",
    primary: { label: "Bazaar", slug: "bazaar" },
    secondary: { label: "Rewards" },
    belief: "Continuous wealth growth and consumer culture.",
    based: "Illuminati",
    culture: "Egyptian",
    quests: "Doing things on the market.",
    verb: "On Consume",
    blurb:
      "The market is the temple. Items are relics, currency is fire — consume, and grow.",
  },
  {
    id: "masonry",
    name: "MeyMasonry",
    crypto: "MeyEarth",
    eye: "foundry",
    color: "#cc00ff",
    primary: { label: "Forge", slug: "forge" },
    secondary: { label: "Crucible" },
    belief: "The architecture of creation — building a better world.",
    based: "Free Masons",
    culture: "Greek",
    quests: "Creating things.",
    verb: "On Creation",
    blurb:
      "The architects of the cult. Template-forged items in the Forge, full card creation in the Crucible.",
  },
  {
    id: "way",
    name: "MeyWay",
    crypto: "MeyWater",
    eye: "hero",
    color: "#0066ff",
    primary: { label: "Prophecies", slug: "prophecies" },
    secondary: { label: "Socials" },
    belief: "Communicating with the other side and pointing the way.",
    based: "Taoist Esoteric",
    culture: "Chinese Myth",
    quests: "Invite a friend, post on other socials — anything social.",
    verb: "On Communion",
    blurb:
      "The pointers of the way. Bet on prediction markets, prophecy quests, and carry the word outward.",
  },
  {
    id: "mandala",
    name: "MeyMandala",
    crypto: "MeyAir",
    eye: "buddy",
    color: "#22e06a",
    primary: { label: "Library", slug: "library" },
    secondary: { label: "Atlas" },
    belief: "Stewardship of all creation and preserving wisdom.",
    based: "Buddhist Esoteric",
    culture: "Indian Myth",
    quests: "Identifying items, completing atlas challenges.",
    verb: "On Reveal",
    blurb:
      "The keepers of wisdom. Your inventory in the Library, every quest mapped across the world in the Atlas.",
  },
  {
    id: "cross",
    name: "MeyCross",
    crypto: "MeyAbyss",
    eye: "vanguard",
    color: "#ff0066",
    primary: { label: "Oracle", slug: "oracle" },
    secondary: { label: "Voting" },
    belief: "Rebirth and sovereignty.",
    based: "Gnostic",
    culture: "Middle East",
    quests: "Voting quests — and every quest failure.",
    verb: "On Death",
    blurb:
      "You play as the Oracle. Your account, your votes — death is a door, and every ending rebirths.",
  },
  {
    id: "void",
    name: "MeyVoid",
    crypto: "MeySky",
    eye: "empire",
    color: "#44ffff",
    primary: { label: "Quests", slug: "quests" },
    secondary: { label: "Transcendance" },
    belief: "Self-overcoming and transcendance.",
    based: "Nietzsche, Zarathustra and the old Sun cult",
    culture: "Samaritans",
    quests: "Quest progression.",
    verb: "On Level Up",
    blurb:
      "The overcomers. Find quests, complete them, and ascend — level up into what you must become.",
  },
  {
    id: "god",
    name: "MeyGod",
    crypto: "MeySun",
    eye: "god",
    color: "#ff0606",
    primary: { label: "Heroes", slug: "heroes" },
    secondary: { label: "Games" },
    belief: "The religion of superheroes — carrying the Promethean fire of heroism.",
    based: "MeyGOD, the real-life religion of superheroes",
    culture: "Superheroes",
    quests: "Hero progression.",
    verb: "On Play",
    blurb:
      "The heroes of the quest. Your hero screen and inventory — and every game the quests are played through.",
  },
];

/** The landing owner — `/` belongs to MeyCult itself. */
export const MEYCULT_OWNER_EYE: MeyEyeBrand = "cult";

export function getCult(id: string): MeyCultCanon {
  return MEY_CULTS.find((c) => c.id === id) ?? MEY_CULTS[0];
}
