/**
 * MeyCult lore for the landing — one entry per cult, drawn from the
 * inspiration canvases in `meycult/lore/inspiration/cults/`.
 *
 * `cults.ts` stays the source of truth for nav/owner mapping; this module
 * owns presentation copy only. Virtue map: Illuminati Justice (proposed),
 * Masonry Temperance, Way Humility, Mandala Prudence, Cross Hope,
 * Void Valor, God Charity.
 */
export interface MeyCultLore {
  /** Creed line under the name. */
  creed: string;
  /** Doctrine paragraph. */
  doctrine: string;
  /** Leader rule for the quest seat. */
  leader: string;
  /** Ranks sketch. */
  ranks: string;
  /** How the primary control plays. */
  primaryDetail: string;
  /** How the secondary control plays. */
  secondaryDetail: string;
  /** The cult's virtue. */
  virtue: string;
  /** Symbols line. */
  symbols: string;
  /** Rites line. */
  rites: string;
  /** Tongue seed line. */
  tongue: string;
  /** Live schism, if any. */
  schism?: string;
  /** CTA microcopy led by the cult verb. */
  cta: string;
}

export const MEY_CULT_LORE: Record<string, MeyCultLore> = {
  illuminati: {
    creed: "What is consumed is consecrated.",
    doctrine:
      "Consumption is worship. Wealth must move through fire — spent, wagered, burned, opened. The only sin is Restriction: to withhold, to clutch, to let wealth stagnate.",
    leader: "The oracle with the most wagered on the quest holds the seat. No founder, no throne — the cult is founded by the people, led per quest.",
    ranks: "Scribal ladder — Fellahin, Scribe, Ledger-Priest, High Priest. Climbed by market performance alone: volume moved, profit tithed, relics turned.",
    primaryDetail:
      "The Market is the temple floor. Items trade as relics, currency burns as fire. Cauldron pools split winnings pro-rata; the winning cult determines the split.",
    secondaryDetail:
      "Rewards open as sealed reliquaries — ritual pack openings with public odds, where every broken seal is an offering.",
    virtue: "Justice",
    symbols: "The Eye everywhere; Horus the patron; amber held, gold perfected, crimson paid.",
    rites: "Open festival fairs by night, closed lodge rites behind sealed doors.",
    tongue: "\u201cConsume, and grow.\u201d",
    schism: "Hoarders who withhold vs circulators who scatter — orthodoxy walks the edge: consume-to-grow.",
    cta: "Consume with us",
  },
  masonry: {
    creed: "Build well, build for all, endure.",
    doctrine:
      "The Architect is a living god, present in the work itself. Every course laid is prayer; the Build participates in the Logos — ordering matter by reason.",
    leader: "Creator of the rarest item used in the quest holds the seat. One perfect relic outranks ten rough stones.",
    ranks: "Lodge ladder — Apprentice, Fellow, Master, plus line offices. Craft streaks compound: consecutive quests earn better forge odds and heavier votes.",
    primaryDetail:
      "The Forge makes items — cards built from templates, honest craft, quick assembly. Floors climb Quarry, Workshop, Middle Chamber, Sanctum.",
    secondaryDetail:
      "The Crucible makes heroes — full card editor, deep custom craft. New vessels are born here, not assembled.",
    virtue: "Temperance",
    symbols: "Square, compass, level, plumb, trowel. Rough ashlar chiseled into perfect ashlar.",
    rites: "Lodge nights — tyling at the door, minutes and dues, degrees worked live.",
    tongue: "\u201cMeet on the level. Part on the square.\u201d",
    schism: "Rough communal builders vs perfect-art masters — many hands against the one flawless work.",
    cta: "Raise the temple",
  },
  way: {
    creed: "The Way that can be named is already behind you.",
    doctrine:
      "All paths are one; wandering itself is the destination. Yield like water, point like a finger, carry the word outward — never force the road.",
    leader: "The truest prophet of the quest holds the seat. Best-called outcomes, not biggest purse.",
    ranks: "Cultivation ranks — Seeker, Human, Earth, Spirit, Celestial. Advanced by prophecy record and communion kept.",
    primaryDetail:
      "Prophecies run as cauldron pools — stake on outcomes, early conviction weighted over late sniping. Copy the great prophets at a capped tenth.",
    secondaryDetail:
      "Socials run on witness and lanterns — commend one companion per quest; kindle invite chains paid on milestones, not clicks.",
    virtue: "Humility",
    symbols: "Water, gates, star-steps; fox intermediaries carrying messages both ways.",
    rites: "Ask, confirm, interpret — one sharp question, cast, then lock with the blocks. Yarrow for weight, coins for daily bread.",
    tongue: "\u201cPoint, don't push.\u201d",
    cta: "Walk with us",
  },
  mandala: {
    creed: "Copy, or watch it rot.",
    doctrine:
      "Stewardship of all creation. Nothing kept is owned; everything kept is owed. Uncopied wisdom rots — what is exported survives every fire.",
    leader: "The greatest revealer of atlas ground that quest holds the seat. The map belongs to whoever walks it.",
    ranks: "Keeper ranks — Novice, Copyist, Illuminator, Librarian, Gate-Keeper. Advanced by copying done and identifications made.",
    primaryDetail:
      "The Library shelves known against unknown — identification is the core rite. Borrowed with deposit, damaged with fines.",
    secondaryDetail:
      "The Atlas plays regions — countries veiled to shrine, burden carried per holding, circuits sealing ground. The most influential cult per region controls trade there.",
    virtue: "Prudence",
    symbols: "Mandala quincunx, goose of discernment, stupas as cold-storage shrines.",
    rites: "Identification rites, clockwise circuit quests, copying merit paid in rice, ink, and patience.",
    tongue: "\u201cName it truly.\u201d",
    cta: "Keep with us",
  },
  cross: {
    creed: "I am from above. I disown you. Let me pass.",
    doctrine:
      "Sovereignty of the spark — no archon, no toll-keeper rules the inner light. Death is a door with seven tolls, and the cult knows every password.",
    leader: "The returned dead — one who died and came back during the quest. Death survived outranks every vote counted.",
    ranks: "Toll-passer ranks — Seeker, Baptized, Sealed, Toll-Knower, Risen. Advanced by rites survived, not years served.",
    primaryDetail:
      "You play as the Oracle — and the Oracle is an account. Every prophecy filed as charge, reading, verification. Unverified prophecies accrue debt.",
    secondaryDetail:
      "Voting by stones in the jar — white yes, black no, cracked open to count. Solemn, slow, unbribable. Exile votes exist for the too-powerful.",
    virtue: "Hope",
    symbols: "Seven toll-gates, phoenix feathers, the narrow bridge — wide for the righteous, hair-thin for the wicked.",
    rites: "Baptisms, pyre rituals, mourning franchise — the mourned are sponsored back.",
    tongue: "\u201cRemember the Name.\u201d",
    cta: "Cross with us",
  },
  void: {
    creed: "What have you done to overcome him?",
    doctrine:
      "Man is a bridge, not an end. Bear the weight, slay the thou-shalt, create as a child. The Last Man — comfort, blinking contentment — is the foil.",
    leader: "The most scarred survivor — never fallen, most overcome. Scars are scripture.",
    ranks: "Bridge ranks — Worm, Ape, Man, Bridge. Advanced by walls broken and dawns kept. The crown is refused, then earned.",
    primaryDetail:
      "This cult owns the quest board itself — where quests are found. Wounds are fuel: what does not kill you is currency.",
    secondaryDetail:
      "Transcendance sheds to ascend — burn levels and currency, keep Marks, Memory, Light. Never mourn the wipe.",
    virtue: "Valor",
    symbols: "Dawn, rope over the abyss, seven-spiked solar crown, torch up and torch down.",
    rites: "Dawn trials facing east — heat, cold shock, hunger. Contempt hour burns comfort for lightning.",
    tongue: "\u201cOvercome thyself.\u201d",
    cta: "Overcome with us",
  },
  god: {
    creed: "Leave, die, transform — return with something for the rest of us.",
    doctrine:
      "Power is stolen fire: it warms the tribe and burns the thief — carry it anyway. Progression must end in service, or it is a villain arc.",
    leader: "The greatest giver to others that quest — most elixirs bestowed, most mantles lifted onto others.",
    ranks: "Mantle ranks — Sidekick, Ally, Heir, Mantle-holder. No hero dies childless: name, relic, and rogues' gallery inherit.",
    primaryDetail:
      "The Hero screen — inventory as myth beats. Aspect decks, masks, witnesses with breakable bonds, vestments split from relics.",
    secondaryDetail:
      "Games as consecrated circles — duels, dice-oracles, god-mask dances, spin-rites. Win the clean path or pay the bloody price; never a dead end.",
    virtue: "Charity",
    symbols: "Masks that make the wearer the god; Promethean fire meter; mantles inherited with the name.",
    rites: "Call, trials, ordeal, boon, resurrection, return-with-elixir. Calendar-locked feasts set the rhythm.",
    tongue: "\u201cReturn with elixir.\u201d",
    cta: "Play with us",
  },
};

export function getCultLore(id: string): MeyCultLore {
  return MEY_CULT_LORE[id] ?? MEY_CULT_LORE.illuminati;
}
