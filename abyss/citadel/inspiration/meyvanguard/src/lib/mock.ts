/** Mock data for the MeyVanguard Bellville inspiration. Frontend only. */

export interface Member {
  id: string;
  name: string;
  handle: string;
  agency: string;
  /** Hero rank — S, A, B, C. Responsibility, not votes. */
  rank: string;
  acts: number;
  endorsements: number;
  streak: number;
}

export interface Campaign {
  id: string;
  memberId: string;
  title: string;
  endorsements: number;
  quorum: number;
  verified: boolean;
  tags: string[];
  time: string;
  loc: string;
}

export interface Agency {
  name: string;
  acts: number;
  members: number;
  trend: string;
}

export interface HowStep {
  n: string;
  title: string;
  body: string;
}

export interface VoteWay {
  key: string;
  label: string;
  blurb: string;
}

export interface RankRung {
  rank: string;
  title: string;
  blurb: string;
}

export interface TeamUp {
  id: string;
  memberId: string;
  brings: string;
  looking: string;
}

export interface Component {
  name: string;
  blurb: string;
}

export const members: Member[] = [
  { id: "nomsa", name: "Nomsa D.", handle: "@nomsa", agency: "Bellville", rank: "S", acts: 41, endorsements: 312, streak: 12 },
  { id: "jan", name: "Jan P.", handle: "@janp", agency: "Kraaifontein", rank: "A", acts: 33, endorsements: 268, streak: 9 },
  { id: "ayanda", name: "Ayanda M.", handle: "@ayanda", agency: "Stellenbosch", rank: "A", acts: 29, endorsements: 241, streak: 14 },
  { id: "pieter", name: "Pieter V.", handle: "@pieter", agency: "Brackenfell", rank: "B", acts: 26, endorsements: 203, streak: 6 },
  { id: "sara", name: "Sara K.", handle: "@sara", agency: "Durbanville", rank: "B", acts: 24, endorsements: 188, streak: 8 },
  { id: "sipho", name: "Sipho N.", handle: "@sipho", agency: "Observatory", rank: "C", acts: 19, endorsements: 151, streak: 5 },
  { id: "zara", name: "Zara A.", handle: "@zara", agency: "Newlands", rank: "C", acts: 15, endorsements: 120, streak: 4 },
  { id: "you", name: "You", handle: "@you", agency: "Your Agency", rank: "—", acts: 0, endorsements: 0, streak: 0 },
];

/** Live campaigns — a real job, a price, a quorum. Endorse it, then go do it. */
export const actions: Campaign[] = [
  { id: "a1", memberId: "nomsa", title: "Repair the ablution block at Bellville Transport Interchange", endorsements: 84, quorum: 100, verified: true, tags: ["Utility", "Sanitation"], time: "2h", loc: "Bellville" },
  { id: "a2", memberId: "pieter", title: "Night patrol roster — Brackenfell South", endorsements: 61, quorum: 80, verified: true, tags: ["Safety"], time: "5h", loc: "Brackenfell" },
  { id: "a3", memberId: "ayanda", title: "Community kitchen, twice weekly — Stellenbosch hall", endorsements: 47, quorum: 60, verified: false, tags: ["Care", "Food"], time: "8h", loc: "Stellenbosch" },
  { id: "a4", memberId: "jan", title: "Plant 40 shade trees along the Kraaifontein corridor", endorsements: 39, quorum: 75, verified: true, tags: ["Land", "Trees"], time: "1d", loc: "Kraaifontein" },
  { id: "a5", memberId: "sara", title: "Tutoring hub — matric maths, Durbanville library", endorsements: 33, quorum: 50, verified: false, tags: ["Mind", "Education"], time: "1d", loc: "Durbanville" },
  { id: "a6", memberId: "sipho", title: "Clear the stormwater inlets before the winter rains", endorsements: 58, quorum: 70, verified: true, tags: ["Utility", "Water"], time: "2d", loc: "Observatory" },
  { id: "a7", memberId: "zara", title: "Open-budget dashboard for the Agency's discretionary spend", endorsements: 44, quorum: 90, verified: false, tags: ["Mind", "Ledger"], time: "3d", loc: "Newlands" },
  { id: "a8", memberId: "nomsa", title: "Fix the leaking water main on Kruskal Avenue", endorsements: 71, quorum: 80, verified: true, tags: ["Utility", "Water"], time: "4d", loc: "Bellville" },
  { id: "a9", memberId: "jan", title: "E-waste drop day at the Bellville Civic Centre", endorsements: 22, quorum: 40, verified: false, tags: ["Land", "Waste"], time: "5d", loc: "Bellville" },
  { id: "a10", memberId: "ayanda", title: "Street-lighting audit for the Tienie Meyer Bridge area", endorsements: 51, quorum: 70, verified: true, tags: ["Safety", "Utility"], time: "6d", loc: "Bellville" },
];

/** The first seven Agencies of the movement — the Western Cape crucible. */
export const agencies: Agency[] = [
  { name: "Bellville", acts: 84, members: 412, trend: "+18%" },
  { name: "Kraaifontein", acts: 61, members: 338, trend: "+22%" },
  { name: "Stellenbosch", acts: 47, members: 219, trend: "+9%" },
  { name: "Brackenfell", acts: 39, members: 187, trend: "+14%" },
  { name: "Durbanville", acts: 33, members: 164, trend: "+7%" },
  { name: "Observatory", acts: 28, members: 141, trend: "+11%" },
  { name: "Newlands", acts: 21, members: 108, trend: "+6%" },
];

/** The loop — how the system actually works. */
export const howItWorks: HowStep[] = [
  { n: "01", title: "Awaken", body: "Join the movement. Membership is free — you arrive as a hero, not a follower." },
  { n: "02", title: "Find your Agency", body: "Join the Agency where you live, or found your own. Any member, any community, no permission." },
  { n: "03", title: "Vote or delegate", body: "Vote every issue yourself, or lend your voice — to a hero you trust, or an AI that votes like you. Recall it anytime." },
  { n: "04", title: "Run a campaign", body: "Pick a real job you can see from your window. Set the price and the quorum. Endorse it — then go do it." },
  { n: "05", title: "Absorb power", body: "Win office, contracts, patrols, soft power — take real authority, and record every bit of it in the open ledger." },
  { n: "06", title: "Return it", body: "Every MeyVanguard works to make their own office unnecessary — power handed back to the people it was drawn from." },
];

/** The three ways your voice can move. */
export const voteWays: VoteWay[] = [
  { key: "self", label: "Vote yourself", blurb: "You decide, issue by issue — directly, with your own weight." },
  { key: "person", label: "Follow a hero", blurb: "Lend your voice to someone you trust — per topic, and revoke it any time." },
  { key: "ai", label: "Delegate to an AI", blurb: "An AI that votes as you would. Inspect it, override it, recall it — it never holds office." },
];

/** Ranks are earned. Higher rank means more responsibility, never more votes. */
export const ranks: RankRung[] = [
  { rank: "S", title: "Hero", blurb: "Carries the most, sets the standard." },
  { rank: "A", title: "Champion", blurb: "Leads campaigns, trusted with the purse." },
  { rank: "B", title: "Fighter", blurb: "Runs missions, holds a Squad together." },
  { rank: "C", title: "Recruit", blurb: "Where everyone starts. Rank is earned." },
];

/** The Call — heroes looking for a squad. */
export const teamUps: TeamUp[] = [
  { id: "t1", memberId: "nomsa", brings: "Grid & water repairs", looking: "A Squad for the water mains" },
  { id: "t2", memberId: "pieter", brings: "Night patrols, street lighting", looking: "Any Squad — weeknights" },
  { id: "t3", memberId: "ayanda", brings: "Kitchens & care work", looking: "A Squad to feed the ward" },
  { id: "t4", memberId: "jan", brings: "Trees, soil, waste", looking: "A Squad for the winter drive" },
  { id: "t5", memberId: "sara", brings: "Tutoring, the ledger", looking: "A Squad to teach and record" },
  { id: "t6", memberId: "sipho", brings: "Stormwater, tools", looking: "A Squad for the rainy season" },
];

/** The main components of the machine. */
export const components: Component[] = [
  { name: "The Agency", blurb: "The base unit. Any member may found one, anywhere, with no threshold and no permission from above." },
  { name: "The Squad", blurb: "A team of heroes inside an Agency, formed around a campaign or a shared purpose." },
  { name: "The Alliance", blurb: "A group of Agencies pulling one current. Any organisation — even another party — may join as a Private Agency." },
  { name: "The Platform", blurb: "Liquid democracy. Vote every issue yourself, or delegate to a hero or an AI — revocable any time, all in the open ledger." },
  { name: "The MeyVanguard", blurb: "A hero who has absorbed real authority — and works to make their own office unnecessary." },
  { name: "The Avatar", blurb: "The founder's seat: one voice that guards the founding values — reasoned, recorded, and answerable to no throne." },
];

export const faqs = [
  {
    q: "Is this another party that wants to rule us?",
    a: "No. Every seat we win becomes open budgets, delegable votes and recallable mandates — power that flows back to your street. We are the last politicians you will ever need to elect.",
  },
  {
    q: "What does liquid democracy actually mean?",
    a: "You vote directly on Agency matters, or lend your voice to someone you trust — per topic, or to an AI that votes like you. It never holds office, and you can recall it with one tap. No five-year wait.",
  },
  {
    q: "What is an Agency?",
    a: "A local, self-governing unit of members. Any member may found one, anywhere, with no threshold and no permission from above. The Alliance links Agencies into one current.",
  },
  {
    q: "What is a Squad?",
    a: "A team of heroes inside an Agency, formed around a campaign or a shared purpose. It holds no public power — its work is service, never coercion.",
  },
  {
    q: "Why bother if we probably won't win?",
    a: "Because the machine has to be built before the money and the mandate arrive. We make our name by doing the work in the open.",
  },
  {
    q: "I'm not political. What's in it for me?",
    a: "A fixed streetlight. A working tap at the station. A patrol that shows up. Start with one act you can see from your window, and the politics takes care of itself.",
  },
];

export function memberById(id: string): Member {
  return members.find((m) => m.id === id) ?? members[0];
}
