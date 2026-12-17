/**
 * The seven direction pages — each expands its landing block with the
 * doctrine behind it in the Constitution. The landing is the spec in
 * miniature; the Constitution is the authority. Clause references are
 * resolved at render from constitution-data.ts, so the doctrine panels
 * always quote the founding law itself.
 */
import type { MeyCoreElement } from "@meymatrix/ui";
import { SEATS } from "./site";

export type DirectionBlock =
  | { kind: "paras"; heading?: string; paragraphs: string[] }
  | { kind: "cards"; heading?: string; eyebrow?: string; cards: { title: string; body: string; meta?: string }[]; cols?: 2 | 3 }
  | { kind: "list"; heading?: string; eyebrow?: string; items: { title: string; body: string }[] }
  | { kind: "doctrine"; heading?: string; eyebrow?: string; clauseNs: number[]; note?: string };

export interface DirectionPageSpec {
  element: MeyCoreElement;
  /** Page heading, e.g. "The Hero". */
  title: string;
  /** Element-accent line. */
  accentLine: string;
  intro: string;
  blocks: DirectionBlock[];
  /** Muster form flavour on this page. */
  musterKind: "muster" | "squad";
  musterTitle: string;
  musterBody: string;
}

const spec = (element: MeyCoreElement, rest: Omit<DirectionPageSpec, "element">): DirectionPageSpec => ({ element, ...rest });

export const DIRECTION_PAGES: DirectionPageSpec[] = [
  spec("sun", {
    title: "The Hero",
    accentLine: "Anyone can be a hero.",
    intro:
      "A hero is a guardian of society — not a politician, not a caste. Anyone who steps in and helps, in any form. This seat is the roll of those people and the record of their acts.",
    blocks: [
      {
        kind: "cards",
        eyebrow: "The founding values",
        heading: "Six values, entrenched",
        cols: 3,
        cards: [
          { title: "Awakening before dogma", body: "Every hero — awakening before dogma. No creed is handed down; the values are lived, argued and recorded.", meta: "Value 1" },
          { title: "Power to the lowest", body: "The ward before the province, the province before the nation. Authority starts where life happens.", meta: "Value 2" },
          { title: "Authority as trust", body: "Held for the people, never owned. Power is a loan, and it gets paid back.", meta: "Value 3" },
          { title: "Many agencies, one awakening", body: "Diversity of form, unity of purpose — every Agency its own shape, all pulling one current.", meta: "Value 4" },
          { title: "The open ledger", body: "Nothing hidden, nothing hoarded. Acts, decisions and money in the permanent public record.", meta: "Value 5" },
          { title: "The duty of redundancy", body: "The leader who makes themselves unnecessary — the best among us works themselves out of a job.", meta: "Value 6" },
        ],
      },
      {
        kind: "paras",
        heading: "How a hero is made here",
        paragraphs: [
          "Being a hero isn't a feeling. It's a decision you make every single day — to stand up when it's easier to stay down, to fix what's broken even when no one is watching. Rank is earned by acts: S carries the most and sets the standard, down to C, the Recruit, where everyone starts.",
          "Your identity in the movement is your Legion roll entry: a hero who accepts the Constitution, recorded openly, with counts public and personal data protected. The Avatar of Awakening — the founder's seat — guards the founding values: one voice, reasoned, recorded, and answerable to no throne.",
        ],
      },
      {
        kind: "doctrine",
        eyebrow: "The doctrine",
        heading: "Identity & stewardship",
        clauseNs: [5, 8, 9, 19, 20],
        note: "Part I names who we are; Part II says how authority is held. The full text lives in the Constitution.",
      },
    ],
    musterKind: "muster",
    musterTitle: "Write your name in the Legion roll",
    musterBody: "Bear witness. Join the muster roll for the first Vigil — founding ward badges for the earliest.",
  }),
  spec("earth", {
    title: "The Agency",
    accentLine: "Your Agency, on the ground.",
    intro:
      "The base unit of the movement. Any hero may found one, anywhere — no threshold, no permission from above. This is the ward machine: stats, ranks and the service board, all in the open.",
    blocks: [
      {
        kind: "paras",
        heading: "Bellville, on the ground",
        paragraphs: [
          "An Agency is a decentralized, self-governing body of heroes in a defined community — a group that goes out into the world to save it. It has a name, a territory, a Legion roll and its own open ledger of acts.",
          "Bellville runs at 412 heroes, 84 acts and a +18% trend. The service board is the ward's honest mirror: Water OK, Electricity degraded, Roads down — reported, backed and closed in the open.",
        ],
      },
      {
        kind: "list",
        eyebrow: "Rank & responsibility",
        heading: "No permanent leader",
        items: [
          { title: "S — Hero", body: "Carries the most, sets the standard." },
          { title: "A — Champion", body: "Leads campaigns, trusted with the purse." },
          { title: "B — Fighter", body: "Runs missions, holds a Squad together." },
          { title: "C — Recruit", body: "Where everyone starts. Rank is earned — and can be lost." },
        ],
      },
      {
        kind: "doctrine",
        eyebrow: "The doctrine",
        heading: "Founding an Agency",
        clauseNs: [12, 13, 18],
        note: "Any hero may found an Agency in any community, with no minimum number of heroes and no permission from any higher structure.",
      },
    ],
    musterKind: "muster",
    musterTitle: "Found your own Agency",
    musterBody: "Leave your name on the muster roll — when your street is ready, the Agency forms around the people who raised their hands first.",
  }),
  spec("sky", {
    title: "The Council",
    accentLine: "Votes you can take back.",
    intro:
      "Where the voting happens: vote every issue yourself, or lend your voice — to a hero you trust, or to your own AI proxy that abstains rather than guesses. Weighted 1–100 by relevance, recorded in the hash-chained archive.",
    blocks: [
      {
        kind: "cards",
        eyebrow: "Three ways to hold your voice",
        cols: 3,
        cards: [
          { title: "Vote yourself", body: "You decide, issue by issue — directly, with your own weight." },
          { title: "Follow a hero", body: "Lend your voice to someone you trust — per topic, and revoke it any time." },
          { title: "Delegate to an AI", body: "An AI that votes as you would. Inspect it, override it, recall it — it never holds office." },
        ],
      },
      {
        kind: "paras",
        heading: "Weighted, not bought",
        paragraphs: [
          "Community votes carry a weight of 1–100 — set by your stake, competence, earned trust and age. Party votes stay equal: one hero, one vote. For issues that affect everyone, the weights level out.",
          "Guarded, not owned. A reasoned veto protects the founding values — nothing else. Every decision lands in the open ledger, so power never quietly changes hands. Delegation is transitive, per-issue or global, and revocable at any time before a vote closes. No vote may be bought, sold or traded — a breach is misconduct.",
        ],
      },
      {
        kind: "doctrine",
        eyebrow: "The doctrine",
        heading: "The Platform & its guards",
        clauseNs: [30, 31, 32, 43],
        note: "Part V builds the Platform; Part VII keeps office-bearers recallable. Recall is reasoned and recorded — not a punishment, but the return of a mandate to its owners.",
      },
    ],
    musterKind: "muster",
    musterTitle: "Take your voice back",
    musterBody: "Join the muster roll and be counted when your ward's Platform opens — then delegate it, revoke it, spend it yourself.",
  }),
  spec("water", {
    title: "The Alliance",
    accentLine: "A group of Agencies, one current.",
    intro:
      "One Agency alone is a puddle. An Alliance pools the acts and resources of many Agencies around a shared purpose — and any organisation, even another party, may join as a Private Agency, keeping its own identity.",
    blocks: [
      {
        kind: "paras",
        heading: "Many agencies, one current",
        paragraphs: [
          "Seven agencies linked around Cape Town — Bellville, Kraaifontein, Stellenbosch, Brackenfell, Durbanville, Observatory and Newlands — across ten routes of shared acts and resources. An Agency may belong to an Alliance without losing its autonomy.",
          "A Private Agency keeps its own internal structure, authority and identity. It is recognised on the Platform for integration, casts no vote of its own, and is never dissolved, merged or absorbed into the Party. Its people vote as individuals, like everyone else.",
        ],
      },
      {
        kind: "cards",
        eyebrow: "How an Alliance holds together",
        cols: 3,
        cards: [
          { title: "Shared purpose", body: "An Alliance forms around a campaign or a current — a river to clean, a grid to build, a ballot to win." },
          { title: "Pooled acts", body: "Acts and resources pool across Agencies; each keeps its own ledger line and its own name." },
          { title: "No surrender of autonomy", body: "Membership never dissolves an Agency. The Alliance holds no public power of its own." },
        ],
      },
      {
        kind: "doctrine",
        eyebrow: "The doctrine",
        heading: "Squads, Alliances & Private Agencies",
        clauseNs: [14, 16, 18],
        note: "Part III defines the Alliance and the Private Agency — affiliation without absorption.",
      },
    ],
    musterKind: "muster",
    musterTitle: "Link your Agency",
    musterBody: "Muster your organisation on the roll — Private Agencies affiliate with their identity intact.",
  }),
  spec("air", {
    title: "The Call",
    accentLine: "Opportunities to help, open to anyone.",
    intro:
      "Available opportunities to help others: raise a need, or answer one. No vote is required to help — and helping earns real stake in the connected Council vote.",
    blocks: [
      {
        kind: "paras",
        heading: "Raise your hand",
        paragraphs: [
          "Every hero on the board is looking for a Squad: water mains, weeknight patrols, feeding the ward, the winter tree drive, teaching and recording, the rainy-season stormwater crew. Rank tells you who carries weight; the looking-for tells you where to stand.",
          "A Squad is a Watch of the Agency and holds no public power — its purpose is service and stewardship. The Legion is free, open to any hero who accepts this Constitution, with voluntary contribution and no refusal on any ground of identity.",
        ],
      },
      {
        kind: "list",
        eyebrow: "Rank on the board",
        heading: "Who carries what",
        items: [
          { title: "S — Hero", body: "Carries the most, sets the standard. Nomsa D. is standing up the water-mains Squad in Bellville." },
          { title: "A — Champion", body: "Leads campaigns, trusted with the purse. Ayanda and Jan are raising kitchen and land Squads." },
          { title: "B — Fighter", body: "Runs missions, holds a Squad together. Pieter and Sara cover patrols, tutoring and the ledger." },
          { title: "C — Recruit", body: "Where everyone starts. Sipho's stormwater crew is exactly how a Recruit becomes a Fighter." },
        ],
      },
      {
        kind: "doctrine",
        eyebrow: "The doctrine",
        heading: "Squads & the Legion",
        clauseNs: [14, 19, 22, 23, 24],
        note: "Part III forms the Squad; Part IV opens the Legion — equal vote in the Party Realm, weighted in the Community Realm, and the right to found, delegate, speak and recall.",
      },
    ],
    musterKind: "squad",
    musterTitle: "Raise your hand for a Squad",
    musterBody: "Tell us which Squad you're answering — the call goes out when your ward's Vigil opens.",
  }),
  spec("fire", {
    title: "The Academy",
    accentLine: "How everything works.",
    intro:
      "In-app guidance for the whole platform — and the information relevant to whatever you're voting on, right where you vote. Nothing gates anything; anyone can act instantly.",
    blocks: [
      {
        kind: "paras",
        heading: "The forging, in order",
        paragraphs: [
          "The Academy teaches the founding values as practice modules: how liquid democracy actually works, how to found an Agency on your street, how to scope and price a campaign, how to stand a Squad, how to absorb power and return it, and the Avatar & the Vision behind it all.",
          "Each module unlocks the next by rank — Recruit, Organizer, Leader, Hero — so the curriculum is the constitution taught in the order a campaign needs it.",
        ],
      },
      {
        kind: "list",
        eyebrow: "The six modules",
        heading: "Locked by rank, earned by acts",
        items: [
          { title: "01 · Liquid Democracy 101 — 8 min · Recruit", body: "How voting, delegation and recall actually work." },
          { title: "02 · Found an Agency — 10 min · Recruit", body: "Start your own, or join the one on your street." },
          { title: "03 · Run a Campaign — 12 min · Organizer", body: "Scope a job, price it, set the quorum it needs." },
          { title: "04 · Stand a Squad — 15 min · Organizer", body: "Build a team of heroes around a mission." },
          { title: "05 · Absorb & Return Power — 18 min · Leader", body: "Take real authority — then hand it back." },
          { title: "06 · The Avatar & the Vision — 20 min · Hero", body: "The founding vision, and the hand that guards it." },
        ],
      },
      {
        kind: "doctrine",
        eyebrow: "The doctrine",
        heading: "Values taught as practice",
        clauseNs: [5, 6, 8, 17],
        note: "Part I's values become the lessons; Part II's stewardship is the graduation — authority held in trust, returned on duty.",
      },
    ],
    musterKind: "muster",
    musterTitle: "Start at Module 01",
    musterBody: "Join the muster roll — Liquid Democracy 101 is eight minutes, and it unlocks everything after it.",
  }),
  spec("abyss", {
    title: "The Sword",
    accentLine: "The machine that gives power back.",
    intro:
      "Not a promise — a machine. What we believe, how it runs, and the parts that make it work. The Sword is home: the cut between the old order and the one we build.",
    blocks: [
      {
        kind: "paras",
        heading: "WE, THE AWAKENED",
        paragraphs: [
          "We don't wait to be rescued. We rise. For too long we were handed promises instead of power — blackouts we were told to accept, taps that run dry, clinics that stay shut, leaders who show up for the photo and disappear until the next vote.",
          "Authority is not a prize to be won. It is a loan from the people, and it gets paid back. Anyone who holds power holds it for us, never over us — and the best among us is the one who works themselves out of a job.",
        ],
      },
      {
        kind: "cards",
        eyebrow: "How it works",
        heading: "01–06, the whole machine",
        cols: 3,
        cards: [
          { title: "01 · Awaken", body: "Join the movement. Membership is free — you arrive as a hero, not a follower." },
          { title: "02 · Find your Agency", body: "Join the Agency where you live, or found your own. Any member, any community, no permission." },
          { title: "03 · Vote or delegate", body: "Vote every issue yourself, or lend your voice — to a hero you trust, or an AI that votes like you. Recall it anytime." },
          { title: "04 · Run a campaign", body: "Pick a real job you can see from your window. Set the price and the quorum. Endorse it — then go do it." },
          { title: "05 · Absorb power", body: "Win office, contracts, patrols, soft power — take real authority, and record every bit of it in the open ledger." },
          { title: "06 · Return it", body: "Every Vanguard works to make their own office unnecessary — power handed back to the people it was drawn from." },
        ],
      },
      {
        kind: "doctrine",
        eyebrow: "The doctrine",
        heading: "Absorption, held in trust",
        clauseNs: [4, 15, 17, 8],
        note: "The mission is absorption by lawful means only — recorded in the open ledger, held in trust for the community, and returned by duty, not by mood.",
      },
    ],
    musterKind: "muster",
    musterTitle: "Write your name in the book",
    musterBody: "Bear witness. Muster roll for the first Vigil — founding ward badges for the earliest.",
  }),
];

/** Page spec by element, for the route pages. */
export function directionPage(element: MeyCoreElement): DirectionPageSpec {
  return DIRECTION_PAGES.find((p) => p.element === element) ?? DIRECTION_PAGES[SEATS.abyss.element === element ? 6 : 0];
}
