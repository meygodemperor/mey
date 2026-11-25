import type { MeyCoreElement } from "../elements";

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
  /** The meymatrix element this cult renders as (its eye AND its glyph). */
  element: MeyCoreElement;
  /** Sigil key — the cult's legacy meygod sigil name (kept as metadata). */
  eye: string;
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
    crypto: "MeyAgency",
    element: "fire",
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
    element: "earth",
    eye: "foundry",
    color: "#cc00ff",
    primary: { label: "Alchemy", slug: "alchemy" },
    secondary: { label: "Crucible" },
    belief: "The architecture of creation — building a better world.",
    based: "Free Masons",
    culture: "Greek",
    quests: "Summoning and crafting.",
    verb: "On Creation",
    blurb:
      "The architects of the cult. Summoned items and crafted relics in Alchemy, full card creation in the Crucible.",
  },
  {
    id: "way",
    name: "MeyWay",
    crypto: "MeyWater",
    element: "water",
    eye: "hero",
    color: "#0066ff",
    primary: { label: "Prophecy", slug: "prophecy" },
    secondary: { label: "Socials" },
    belief: "Communicating with the other side and pointing the way.",
    based: "Taoist Esoteric",
    culture: "Chinese Myth",
    quests: "Backing prophecies, inviting others.",
    verb: "On Communion",
    blurb:
      "The pointers of the way. Browse prophecy markets, back your read, and carry the word outward.",
  },
  {
    id: "mandala",
    name: "MeyMandala",
    crypto: "MeyAir",
    element: "air",
    eye: "buddy",
    color: "#22e06a",
    primary: { label: "Treasury", slug: "treasury" },
    secondary: { label: "Comments" },
    belief: "Stewardship of all creation and preserving wisdom.",
    based: "Buddhist Esoteric",
    culture: "Indian Myth",
    quests: "Holding, identifying, and revealing.",
    verb: "On Reveal",
    blurb:
      "The keepers of wisdom. Your wallet and inventory in the Treasury — every balance and every tarot in one place.",
  },
  {
    id: "cross",
    name: "MeyCross",
    crypto: "MeyAbyss",
    element: "abyss",
    eye: "vanguard",
    color: "#ff0066",
    primary: { label: "Occult", slug: "occult" },
    secondary: { label: "Chats" },
    belief: "Rebirth and sovereignty.",
    based: "Gnostic",
    culture: "Middle East",
    quests: "Alignment, and every quest failure.",
    verb: "On Death",
    blurb:
      "You play as the oracle. The Occult is your account, your cult alignment, and the lore of every faction.",
  },
  {
    id: "void",
    name: "MeyVoid",
    crypto: "MeySky",
    element: "sky",
    eye: "empire",
    color: "#44ffff",
    primary: { label: "Atlas", slug: "atlas" },
    secondary: { label: "Avatar" },
    belief: "Self-overcoming and avatar.",
    based: "Nietzsche, Zarathustra and the old Sun cult",
    culture: "Samaritans",
    quests: "Quest progression.",
    verb: "On Level Up",
    blurb:
      "The overcomers. The Atlas is the quest board — find quests, lock your build and cult, and wager.",
  },
  {
    id: "god",
    name: "MeyGod",
    crypto: "MeyAvatar",
    element: "sun",
    eye: "god",
    color: "#ff0606",
    primary: { label: "Pyramid", slug: "pyramid" },
    secondary: { label: "Games" },
    belief: "The religion of superheroes — carrying the Promethean fire of heroism.",
    based: "MeyGOD, the real-life religion of superheroes",
    culture: "Superheroes",
    quests: "Hero progression.",
    verb: "On Play",
    blurb:
      "The heroes of the quest. The Pyramid is your hero — set tarot on your hero and build the vessel you play.",
  },
];

/** The landing owner — `/` belongs to MeyCult itself. */
export const MEYCULT_OWNER_EYE = "cult";

export function getCult(id: string): MeyCultCanon {
  return MEY_CULTS.find((c) => c.id === id) ?? MEY_CULTS[0];
}

/**
 * Canon order, left → right — the correct reading order of the seven cults.
 * This is the order to use for strips, navs and the flyer. `MEY_CULTS` itself
 * is stored in a different order (its landing-section order), so always read
 * the canon through here.
 */
export const MEY_CULT_ORDER = [
  "cross",
  "illuminati",
  "masonry",
  "god",
  "way",
  "mandala",
  "void",
] as const satisfies readonly string[];

/** The seven cults in canon order (left → right). */
export function meyCultsInCanonOrder(): MeyCultCanon[] {
  return MEY_CULT_ORDER.map((id) => getCult(id));
}
