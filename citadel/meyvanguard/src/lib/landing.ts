/**
 * Landing copy and data — one module for the whole front page, pulled
 * from the live site at meyvanguard.meygod.com. Every number rendered
 * on the page comes from here once (stats, ranks, board lines,
 * modules), so the landing and the direction pages never drift.
 */
import type { MeyElement } from "@meymatrix/ui";
import { SEATS, type VanguardSeat } from "./site";

/** A direction as the landing presents it: eye, section title, accent
 *  line in the element's own colour, intro paragraph. */
export interface DirectionBlock {
  seat: VanguardSeat;
  /** Section heading, e.g. "The Agency". */
  title: string;
  /** Element-accent line under the heading. */
  accentLine: string;
  /** Muted intro paragraph. */
  intro: string;
}

export function directionBlock(element: MeyElement, title: string, accentLine: string, intro: string): DirectionBlock {
  return { seat: SEATS[element], title, accentLine, intro };
}

/* ---- hero ---- */
export const HERO = {
  eyebrow: "Bellville · Cape Town · 4 November 2026",
  title: "Awaken. Overcome. Transcend.",
  subtitle: "Power to the People, by its Heroes",
} as const;

/* ---- the sword: vision, mission, how it works, components ---- */
export const VISION =
  "Complete decentralized authority by the people — every authority affecting a community brought back under the power of that community, from the ward up.";
export const MISSION =
  "Build the machine that makes itself unnecessary — take real authority, record every bit of it in the open, and hand the power to the people who live with the consequences.";

export const HOW_STEPS = [
  { n: "01", title: "Awaken", body: "Join the movement. Membership is free — you arrive as a hero, not a follower." },
  { n: "02", title: "Find your Agency", body: "Join the Agency where you live, or found your own. Any member, any community, no permission." },
  { n: "03", title: "Vote or delegate", body: "Vote every issue yourself, or lend your voice — to a hero you trust, or an AI that votes like you. Recall it anytime." },
  { n: "04", title: "Run a campaign", body: "Pick a real job you can see from your window. Set the price and the quorum. Endorse it — then go do it." },
  { n: "05", title: "Absorb power", body: "Win office, contracts, patrols, soft power — take real authority, and record every bit of it in the open ledger." },
  { n: "06", title: "Return it", body: "Every Vanguard works to make their own office unnecessary — power handed back to the people it was drawn from." },
] as const;

export const COMPONENTS = [
  { title: "The Agency", body: "The base unit. Any member may found one, anywhere, with no threshold and no permission from above." },
  { title: "The Squad", body: "A team of heroes inside an Agency, formed around a campaign or a shared purpose." },
  { title: "The Alliance", body: "A group of Agencies pulling one current. Any organisation — even another party — may join as a Private Agency." },
  { title: "The Platform", body: "Liquid democracy. Vote every issue yourself, or delegate to a hero or an AI — revocable any time, all in the open ledger." },
  { title: "The Vanguard", body: "A hero who has absorbed real authority — and works to make their own office unnecessary." },
  { title: "The Avatar", body: "The founder's seat: one voice that guards the founding values — reasoned, recorded, and answerable to no throne." },
] as const;

/* ---- the agency: ward stats, ranks, service board ---- */
export const AGENCY_STATS = {
  name: "Bellville",
  place: "Ward · Cape Town Metro",
  heroes: 412,
  acts: 84,
  trend: "+18%",
} as const;

export const RANKS = [
  { rank: "S", title: "Hero", body: "Carries the most, sets the standard." },
  { rank: "A", title: "Champion", body: "Leads campaigns, trusted with the purse." },
  { rank: "B", title: "Fighter", body: "Runs missions, holds a Squad together." },
  { rank: "C", title: "Recruit", body: "Where everyone starts. Rank is earned." },
] as const;

export type ServiceStatus = "OK" | "Degraded" | "Down";

export const SERVICE_BOARD: { service: string; when: string; status: ServiceStatus }[] = [
  { service: "Water", when: "2h ago", status: "OK" },
  { service: "Electricity", when: "1d ago", status: "Degraded" },
  { service: "Roads", when: "3d ago", status: "Down" },
  { service: "Street lighting", when: "1d ago", status: "Degraded" },
  { service: "Waste collection", when: "5h ago", status: "OK" },
  { service: "Safety & patrols", when: "30m ago", status: "OK" },
];

/* ---- the council demo ---- */
export const COUNCIL_MODES = [
  { id: "vote", label: "Vote myself", message: "You vote every issue yourself. Your voice moves for no one but you." },
  { id: "hero", label: "Follow a hero", message: "Your voice stands with a hero you trust. One tap recalls it — no five-year wait." },
  { id: "ai", label: "Delegate to an AI", message: "An AI votes as you would. Inspect every call, override it, recall it any time." },
  { id: "hold", label: "Hold my own vote", message: "Your voice is undelegated. Nothing moves in your name until you mark it." },
] as const;

/* ---- the alliance: linked agencies + routes ---- */
export interface AllianceNode {
  id: string;
  label: string;
  /** Position in the diagram's 400×360 box. */
  x: number;
  y: number;
}

export const ALLIANCE_NODES: AllianceNode[] = [
  { id: "bellville", label: "Bellville", x: 200, y: 44 },
  { id: "kraaifontein", label: "Kraaifontein", x: 66, y: 110 },
  { id: "stellenbosch", label: "Stellenbosch", x: 332, y: 104 },
  { id: "brackenfell", label: "Brackenfell", x: 132, y: 196 },
  { id: "durbanville", label: "Durbanville", x: 272, y: 196 },
  { id: "observatory", label: "Observatory", x: 96, y: 288 },
  { id: "newlands", label: "Newlands", x: 202, y: 312 },
  { id: "private", label: "Private Agency", x: 332, y: 268 },
];

/** Dashed routes between agencies (10, as the board counts them). */
export const ALLIANCE_EDGES: [string, string][] = [
  ["bellville", "kraaifontein"],
  ["bellville", "stellenbosch"],
  ["bellville", "durbanville"],
  ["bellville", "brackenfell"],
  ["kraaifontein", "brackenfell"],
  ["brackenfell", "observatory"],
  ["durbanville", "private"],
  ["observatory", "newlands"],
  ["newlands", "private"],
  ["stellenbosch", "durbanville"],
];

/* ---- the call: squad board ---- */
export interface HeroCall {
  rank: string;
  name: string;
  handle: string;
  town: string;
  skill: string;
  lookingFor: string;
}

export const HERO_CALLS: HeroCall[] = [
  { rank: "S", name: "Nomsa D.", handle: "@nomsa", town: "Bellville", skill: "Grid & water repairs", lookingFor: "A Squad for the water mains" },
  { rank: "B", name: "Pieter V.", handle: "@pieter", town: "Brackenfell", skill: "Night patrols, street lighting", lookingFor: "Any Squad — weeknights" },
  { rank: "A", name: "Ayanda M.", handle: "@ayanda", town: "Stellenbosch", skill: "Kitchens & care work", lookingFor: "A Squad to feed the ward" },
  { rank: "A", name: "Jan P.", handle: "@janp", town: "Kraaifontein", skill: "Trees, soil, waste", lookingFor: "A Squad for the winter drive" },
  { rank: "B", name: "Sara K.", handle: "@sara", town: "Durbanville", skill: "Tutoring, the ledger", lookingFor: "A Squad to teach and record" },
  { rank: "C", name: "Sipho N.", handle: "@sipho", town: "Observatory", skill: "Stormwater, tools", lookingFor: "A Squad for the rainy season" },
];

/* ---- the academy: six modules ---- */
export interface AcademyModule {
  n: string;
  title: string;
  minutes: number;
  body: string;
  /** Rank needed to unlock — shown on the row. */
  unlock: string;
  /** Starting progress 0–100 (the live board's states). */
  progress: number;
}

export const ACADEMY_MODULES: AcademyModule[] = [
  { n: "01", title: "Liquid Democracy 101", minutes: 8, body: "How voting, delegation and recall actually work.", unlock: "Recruit", progress: 100 },
  { n: "02", title: "Found an Agency", minutes: 10, body: "Start your own, or join the one on your street.", unlock: "Recruit", progress: 100 },
  { n: "03", title: "Run a Campaign", minutes: 12, body: "Scope a job, price it, set the quorum it needs.", unlock: "Organizer", progress: 55 },
  { n: "04", title: "Stand a Squad", minutes: 15, body: "Build a team of heroes around a mission.", unlock: "Organizer", progress: 0 },
  { n: "05", title: "Absorb & Return Power", minutes: 18, body: "Take real authority — then hand it back.", unlock: "Leader", progress: 0 },
  { n: "06", title: "The Avatar & the Vision", minutes: 20, body: "The founding vision, and the hand that guards it.", unlock: "Hero", progress: 0 },
];
