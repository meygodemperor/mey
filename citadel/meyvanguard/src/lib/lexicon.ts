/**
 * The MeyVanguard lexicon — Mey word → plain job → seat/system →
 * constitution clause. The standardisation artifact: the same words mean
 * the same grounded things in every Mey app. Source of truth for the
 * vocabulary itself is MeyGateway (meyempire.com); this file maps the
 * MeyVanguard seat vocabulary onto plain functions and clauses.
 */

export interface LexiconEntry {
  /** The Mey word, as used across the apps. */
  word: string;
  /** The plain, grounded job it names. */
  plain: string;
  /** Where it lives in MeyVanguard (seat or system). */
  home: string;
  /** Constitution clauses that speak to it, if any. */
  clauses?: number[];
}

export const LEXICON: LexiconEntry[] = [
  { word: "Hero", plain: "A member who helps — anyone who steps in when there's a problem or a concern. Not an office, not a caste.", home: "Hero seat · /hero", clauses: [19, 22, 23] },
  { word: "Agency", plain: "A local crew: a physical group of heroes based in a place, working together — like a friends-of-the-park group, for helping in any form.", home: "Agency seat · /agency", clauses: [12] },
  { word: "Alliance", plain: "Agencies together: how local agencies communicate and coordinate action with one another.", home: "Alliance seat · /alliance", clauses: [14] },
  { word: "Council", plain: "Where the voting happens — the voting platform, and the public archive of decisions.", home: "Council seat · /council", clauses: [28, 35] },
  { word: "Matter", plain: "A question put to a defined scope for a collective decision: vote, delegate, close, execute.", home: "Council system", clauses: [29, 32] },
  { word: "Opportunity", plain: "A concrete chance to help: a raised concern, a task, a need. Anyone can answer — no vote required to help.", home: "Call seat · /call" },
  { word: "Call", plain: "The board of available opportunities to help others. Participation earns relevance on connected votes.", home: "Call seat · /call", clauses: [14] },
  { word: "Delegation", plain: "Lending your voice to a hero you trust — per issue, per topic, or globally — revocable any time before a vote closes.", home: "Council system", clauses: [31] },
  { word: "Proxy", plain: "Your AI delegate: votes only from positions you recorded, explains why, abstains rather than guessing. Yours, not a stranger's.", home: "Council system · Sword → Voice", clauses: [31] },
  { word: "Weight", plain: "Your voting power on a matter, 1–100, by how connected you are: stake, competence, trust, age. Yours to inspect.", home: "Council system · Sword → Voice", clauses: [30] },
  { word: "Quorum", plain: "The minimum participation for a decision to count: enough distinct people, enough weighted turnout.", home: "Council system", clauses: [32] },
  { word: "Mandate", plain: "Execution ownership after a vote passes: a named hero, a status, updates — done in the open.", home: "Council system", clauses: [8, 15] },
  { word: "Archive", plain: "The public, permanent record of decisions — tallies, weight breakdowns, and hash-chained snapshots. The open ledger's home.", home: "Council seat · /council/archive", clauses: [32, 34] },
  { word: "Sword", plain: "Your own account and record: your voting power, what you're helping with, your public profile and your private stuff.", home: "Sword seat · /sword" },
  { word: "Academy", plain: "In-app guidance: how everything works, and the information relevant to the matter in front of you.", home: "Academy seat · /academy" },
  { word: "Act", plain: "A verified instance of helping, recorded openly. Acts are how competence is earned.", home: "Hero seat · record systems", clauses: [13, 15] },
  { word: "Rank", plain: "An earned display of how much a hero has helped: C → B → A → S. Identity vocabulary; confers no power.", home: "Hero seat · Sword → Record", clauses: [13] },
  { word: "Legion", plain: "The roll of all heroes — membership recorded openly, counts public, personal data protected.", home: "Hero seat · /hero", clauses: [19, 20, 27] },
  { word: "Vanguard", plain: "A hero proven by acts who has absorbed real authority into the system and holds it in trust. Identity vocabulary in v1.", home: "Identity layer", clauses: [15, 17] },
  { word: "Avatar", plain: "The founder symbol of the awakening. In this app: an emblem and a story, with no in-app powers.", home: "Public record", clauses: [9, 10, 11] },
];
