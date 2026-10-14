/**
 * MeyCult deep lore — the material behind each control page, drawn from the
 * inspiration canvases in `meycult/lore/inspiration/cults/`. The landing
 * section gives the one-breath summary; these pages are where a visitor can
 * read the world and the part of the game their cult runs, in full.
 *
 * Presentation copy only (mirrors how `lore.ts` complements `cults.ts`).
 */

export interface MeyDepthSection {
  /** Section heading. */
  title: string;
  /** Body lines (plain text, no markdown). */
  lines: string[];
}

export interface MeyCultDepth {
  /** The controls this cult owns, primary first. */
  controls: string;
  /** One-line statement of the part of the game this cult runs. */
  intro: string;
  /** The deeper lore, in reading order. */
  sections: MeyDepthSection[];
  /** In-character phrases. */
  tongue: string[];
}

export const MEY_CULT_DEPTH: Record<string, MeyCultDepth> = {
  illuminati: {
    controls: "Bazaar · Rewards",
    intro:
      "MeyIlluminati runs the economy — the Bazaar, where all seven cult coins are traded at live USDT prices, and relics change hands.",
    sections: [
      {
        title: "Doctrine — Sacred Consumption",
        lines: [
          "Consumption is worship. Wealth must move through fire — spent, wagered, burned, opened. What passes through flame returns greater.",
          "The only sin is Restriction: to withhold, to clutch, to let wealth stagnate. The flame never judges the appetite — only the refusal to feed it.",
          "Creed: “What is consumed is consecrated.”",
        ],
      },
      {
        title: "The seat — founded by the people",
        lines: [
          "No founder, no permanent throne. Each quest raises its own leader: the oracle with the most wagered on that quest holds the seat.",
          "The seat rotates every quest. The leader opens the bazaar, calls the rites, and is first into the flame.",
        ],
      },
      {
        title: "Ranks — the scribal ladder",
        lines: [
          "Fellahin → Scribe → Ledger-Priest → Temple Steward → High Priest.",
          "Climbed by market performance alone — volume moved, profit tithed, relics turned. The ledger is the examination.",
        ],
      },
      {
        title: "The Bazaar — this control",
        lines: [
          "The temple floor. Trade all seven cult coins at live USDT prices, and buy and sell relics. Cards are items; coins are currency.",
          "Full crypto trading between coins; our coins only for now, the wider exchange and merch shop later.",
          "Verbs of the floor: list, snipe, flip, corner, seed, resolve, witness.",
          "Regioned trading arrives with the Atlas — the most influential cult in a region controls trade there.",
        ],
      },
      {
        title: "Rewards — the secondary",
        lines: [
          "Sealed reliquaries: ritual pack openings with public odds. Devotion to one set guarantees the miracle (set-scoped pity); shards chase the exact relic.",
          "A wonder-tithe lets you gift a copy of your pull back to the cult board.",
        ],
      },
      {
        title: "Schism — hoarders versus circulators",
        lines: [
          "Hoarders withhold wealth and refuse the flame; circulators tithe everything away and starve the Fire. Orthodoxy walks the edge: consume-to-grow, neither clutch nor scatter.",
        ],
      },
    ],
    tongue: ["“Consume, and grow.”", "“Wealth in motion is wealth alive.”", "“Beware the cold purse.”"],
  },

  masonry: {
    controls: "Alchemy · Crucible",
    intro:
      "MeyMasonry runs the crafting bench — Alchemy, where items are summoned from templates under real conditions and finished with tarot mods.",
    sections: [
      {
        title: "Tenet — Stoic Craft",
        lines: [
          "Build well: cut false impressions, true work only. Build for all: credit the crew, the temple belongs to everyone.",
          "Endure: ship through fear, enough is at hand, no bloat. The Build participates in the Logos — ordering matter by reason.",
        ],
      },
      {
        title: "The Architect",
        lines: [
          "A living god, present in the work itself — not an absent ideal. Every course laid is prayer; every stone squared is communion.",
          "The plan reveals itself course by course to those who labor.",
        ],
      },
      {
        title: "The seat — the rarest hand",
        lines: [
          "The creator of the rarest item used in the quest holds the seat. Rarest beats most — one perfect relic outranks ten rough stones.",
          "Mastery proven fresh, never inherited; the seat rotates every quest.",
        ],
      },
      {
        title: "Ranks — the lodge ladder",
        lines: [
          "Apprentice → Fellow → Master, plus line offices (Stewards, Deacons, Wardens).",
          "Climbed by craft streaks: consecutive quests compound rights — better forge odds, template priority, heavier votes.",
        ],
      },
      {
        title: "Alchemy — this control",
        lines: [
          "Summon (craft) items from templates under real conditions: time locks, meta-quest unlocks. Challenges can reward a summon-spell that creates items.",
          "Upgrade finished work with tarot mods, support-gem style. The workbench also cooks recipes and settles bounties, so any reward locked during a quest unlocks here.",
          "The temple ascends as you craft: Quarry (rough material) → Workshop (shaping) → Middle Chamber (wages, mastery tested) → Sanctum (end-room rites).",
          "In Early Access this is items and tarot; the full card editor — the Crucible, where new hero vessels are born — comes after.",
        ],
      },
      {
        title: "Schism — rough versus perfect",
        lines: [
          "Rough builders favor communal craft and good-enough temples for all; perfect masters hold that one flawless work outweighs a hundred rough walls. The lodge holds both — barely.",
        ],
      },
    ],
    tongue: ["“Meet on the level.”", "“Part on the square.”", "“The temple rises one course at a time.”"],
  },

  way: {
    controls: "Prophecy · Socials",
    intro:
      "MeyWay runs the market — Prophecy, the prediction markets shaped like Polymarket where every question becomes a quest.",
    sections: [
      {
        title: "Doctrine — Way-is-Wandering",
        lines: [
          "All paths are one; wandering itself is the destination. Yield, point, carry the word outward — soft water wears hard stone.",
          "Never force the road: foster, don't drive; guide, don't command. Creed: “The Way that can be named is already behind you.”",
        ],
      },
      {
        title: "The seat — the truest prophet",
        lines: [
          "The truest prophet of the quest holds the seat: best-called outcomes, record over riches.",
          "Yesterday's prophet walks as today's pilgrim; the seat rotates every quest.",
        ],
      },
      {
        title: "Ranks — Cultivation",
        lines: [
          "Seeker → Human → Earth → Spirit → Celestial. Advanced by prophecy record and communion kept, not by volume.",
          "The fail-state is the Ghost — the ascension that got stuck sideways.",
        ],
      },
      {
        title: "Prophecy — this control",
        lines: [
          "The market itself: browse questions shaped like Polymarket, read the odds, and back your read. Every prophecy has a location.",
          "Pools settle cauldron-style — winners split the losers, with early conviction weighted over late sniping.",
          "Prophecies can be created by hand, or auto-created from aggregate sources like Polymarket.",
        ],
      },
      {
        title: "Socials — the secondary",
        lines: [
          "Witness and lantern: commend one companion per quest and let favor accrue; kindle invite chains paid on milestones, not clicks.",
          "For Early Access, socials stay minimal — comments only, carried on the quest tablets.",
        ],
      },
    ],
    tongue: ["“Point, don't push.”", "“Still water sees deepest.”", "“One question, one stick.”"],
  },

  mandala: {
    controls: "Treasury · Comments",
    intro:
      "MeyMandala runs the vault — the Treasury, your wallet and inventory, every balance and every tarot in one place.",
    sections: [
      {
        title: "Doctrine — Copy-or-Rot",
        lines: [
          "Share to save: uncopied wisdom rots; what is exported survives the fire. Nothing kept is owned; everything kept is owed.",
          "Creed: “The archive is not a hoard. It is a garden — copy, or watch it rot.”",
        ],
      },
      {
        title: "The seat — the greatest revealer",
        lines: [
          "The greatest revealer of atlas ground holds the seat: most new country unveiled, most fog lifted.",
          "The map belongs to whoever walks it; the seat rotates every quest.",
        ],
      },
      {
        title: "Ranks — Keepers",
        lines: [
          "Novice → Copyist → Illuminator → Librarian → Gate-Keeper. Advanced by copying done, translations completed, identifications made.",
          "Only the high ranks enter the restricted vault — the chained books stay chained.",
        ],
      },
      {
        title: "Treasury — this control",
        lines: [
          "Your inventory and your wallet. The MeySolar eye shows all seven balances at a glance; tab between wallet and the cards you hold.",
          "The identification rite is the core: name it truly, shelve it rightly, reveal its story. Borrowed with deposit, damaged with fines.",
        ],
      },
      {
        title: "The Atlas — where the map lives",
        lines: [
          "The full region game: the real world mapped by country, veiled → whispered → enthralled → shrine. Every holding adds burden; pilgrimage circuits seal ground.",
          "The most influential cult per region controls trade there — the live wire into the Bazaar.",
        ],
      },
    ],
    tongue: ["“Name it truly.”", "“Copy, or rot.”", "“The map is veiled until walked.”"],
  },

  cross: {
    controls: "Occult · Chats",
    intro:
      "MeyCross runs the operator — the Occult, your account, your cult alignment, and the lore of every faction.",
    sections: [
      {
        title: "Doctrine — No Archons",
        lines: [
          "Sovereignty of the spark: no archon, no toll-keeper rules the inner light. Death is a door with seven tolls, and the cult knows every password.",
          "The world is a dim prison built from stolen light; gnosis is the lockpick. Creed: “I am from above. I disown you. Let me pass.”",
        ],
      },
      {
        title: "The seat — the returned dead",
        lines: [
          "The returned dead holds the seat: one who died and came back during the quest. Death survived outranks every vote counted.",
          "Each death mints a new authority; no one returns twice crowned.",
        ],
      },
      {
        title: "Ranks — Toll-Passers",
        lines: [
          "Seeker → Baptized → Sealed → Toll-Knower → Risen. Advanced by rites survived and tolls passed, not by years served.",
        ],
      },
      {
        title: "Occult — this control",
        lines: [
          "You play as the operator — and the operator is an account. Every prophecy is filed as charge, reading, verification; the ledger never forgets.",
          "Spin the cult carousel to read every faction's lore, see its members, and choose your alignment. Majors unlock only in the cult you join.",
          "For Early Access, the social layer is comments: the cults talk, the oaths are read.",
        ],
      },
      {
        title: "The crossing",
        lines: [
          "Seven toll-gates, seven passwords. The narrow bridge is wide for the righteous and hair-thin for the wicked. Quest failure belongs to this cult — every ending rebirths.",
        ],
      },
    ],
    tongue: ["“Remember the Name.”", "“She crossed at the third toll.”", "“The door knows the password.”"],
  },

  void: {
    controls: "Atlas · Transcendance",
    intro:
      "MeyVoid runs the quest board — the Atlas, where quests are found, locked, and played.",
    sections: [
      {
        title: "Doctrine — Overcome Thyself",
        lines: [
          "Man is a bridge, not an end — what is great in us is that we cross. Bear, break, birth: carry the weight, slay the thou-shalt, create as a child.",
          "The Last Man — comfort, blinking contentment, the refused ascent — is the foil. Creed: “What have you done to overcome him?”",
        ],
      },
      {
        title: "The seat — the most scarred survivor",
        lines: [
          "The most scarred survivor holds the seat: never fallen, most overcome. Scars are scripture; survived-with-one-HP outranks clean victories.",
          "Yesterday's scars don't fight today's trials; the seat rotates every quest.",
        ],
      },
      {
        title: "Ranks — Veils of the Sun",
        lines: [
          "Worm → Ape → Man → Bridge. Advanced by walls broken and dawns kept, not by time served.",
          "The crown is refused at rank three and earned at rank six. Never max level — great in us is being a bridge.",
        ],
      },
      {
        title: "Atlas — this control",
        lines: [
          "The quest board itself, where quests are found. Every cult runs on this board.",
          "Find a quest, lock your build and cult, set your wager, and play it. Wounds are fuel: what does not kill you is currency.",
          "For Early Access the Atlas is a mission-select list, not a full map — every quest still carries a location.",
        ],
      },
      {
        title: "Transcendance — the secondary",
        lines: [
          "Simple prestige: burn levels, offerings, and mundane currency to ascend, keeping Marks, Memory, and Light.",
          "Forward-copy only — what burns, what endures, what awaits beyond the gate. Never mourn the reset; rebuild faster, peak higher.",
        ],
      },
    ],
    tongue: ["“Overcome thyself.”", "“The Void is my crown.”", "“Remain true to the earth.”"],
  },

  god: {
    controls: "Pyramid · Games",
    intro:
      "MeyGod runs the hero — the Pyramid, where you set tarot on your warframe and build the vessel you play.",
    sections: [
      {
        title: "Doctrine — Pass the Fire",
        lines: [
          "Power is stolen fire: it warms the tribe and burns the thief — carry it anyway. Every boon must become someone else's elixir, or the bearer is a villain.",
          "Progression must end in service, or it is a villain arc. Creed: “Leave, die, transform — return with something for the rest of us.”",
        ],
      },
      {
        title: "The seat — the greatest giver",
        lines: [
          "The greatest giver to others holds the seat: most elixirs bestowed, most mantles lifted onto others.",
          "Giving, not keeping, is the crown; the seat rotates every quest.",
        ],
      },
      {
        title: "Ranks — Mantles",
        lines: [
          "Sidekick → Ally → Heir → Mantle-holder. No hero dies childless: name, relic, and rogues' gallery inherit.",
          "Masks are offices, not faces — one saint may herald, mentor, and trickster in turn.",
        ],
      },
      {
        title: "Pyramid — this control",
        lines: [
          "The hero screen, treated as a reliquary rather than a backpack: inventory as myth beats, not loot slots.",
          "Build your warframe: a mod section plus equipment. Set tarot on the hero and relics in their hands — relics decide how many tarot they can carry.",
          "Hero equipment is shared across all oracles; the mods you socket onto it are yours. Early Access is tarot mods only — no item cards, no hero cards.",
        ],
      },
      {
        title: "Games — the secondary",
        lines: [
          "Every game is a rite, and every rite needs its circle drawn first: duels and races, dice-oracles, god-mask dances, spin-rites survived.",
          "Win takes the clean path, lose takes the bloody one — never a dead end.",
        ],
      },
    ],
    tongue: ["“Return with elixir.”", "“To play is to pray with a winner.”", "“The circle is drawn. Enter.”"],
  },
};

export function getCultDepth(id: string): MeyCultDepth {
  return MEY_CULT_DEPTH[id] ?? MEY_CULT_DEPTH.illuminati;
}
