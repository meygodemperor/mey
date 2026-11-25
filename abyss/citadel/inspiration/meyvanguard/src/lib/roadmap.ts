/**
 * The Roadmap of MeyVanguard — structured content for the /roadmap page.
 *
 * Figures are the IEC's published 2024 national & provincial election numbers
 * (quota / 15% signature thresholds and deposits), used as the best available
 * baseline. Every election recalculates them. Quota = the votes it took to win
 * one seat in the preceding election; an unrepresented contestant must show
 * signatures equal to 15% of the relevant quota.
 *
 * Brand-free strings only: sections render the brand lockup in JSX.
 */

/* ---------- the north star ---------- */

export interface Milestone {
  id: string;
  label: string;
  title: string;
  window: string;
  state: "now" | "next" | "later";
  body: string;
  points: string[];
}

export const MILESTONES: Milestone[] = [
  {
    id: "found",
    label: "Milestone 1",
    title: "Found & register nationally",
    window: "2026",
    state: "now",
    body:
      "Adopt the Constitution, form the non-profit company, and register the Party under section 15 of the Electoral Commission Act, 51 of 1996, for the entire Republic.",
    points: [
      "Registration needs the names and signatures of 1 000 registered voters and a registration fee (about R5 000 in 2024).",
      "Registration is not ballot access — it is the licence to stand.",
    ],
  },
  {
    id: "machine",
    label: "Milestone 2",
    title: "Build the machine",
    window: "2026 – 2028",
    state: "next",
    body:
      "Stand up the Agencies, Squads and Alliances, open the Platform and the open ledger, and recruit and vet the slate — so the campaign is a movement, not a head office.",
    points: [
      "Recruit about 200 vetted heroes for the lists (the lean option is about 130).",
      "Build the signature engine long before the OCNS window opens.",
    ],
  },
  {
    id: "seats",
    label: "Milestone 3",
    title: "Win seats & a national voice",
    window: "2029",
    state: "later",
    body:
      "Contest the national election and land a real Coalition in the National Assembly — the target is 10–15 seats, with a stretch of 20–25.",
    points: [
      "Even one seat is the switch: represented, PRF-funded, and exempt from the 15% gate next time.",
    ],
  },
  {
    id: "majority",
    label: "Milestone 4",
    title: "Win the majority & the mandate",
    window: "2034",
    state: "later",
    body:
      "Grow the Coalition into a majority of the National Assembly — 201 of 400 votes — and elect the Avatar of Awakening as President from among the members of the House.",
    points: [
      "The President is not directly elected: the National Assembly chooses, from its own members, by a majority of the votes cast.",
    ],
  },
  {
    id: "rewrite",
    label: "Milestone 5",
    title: "Rewrite the rules",
    window: "Beyond 2034",
    state: "later",
    body:
      "Move South Africa to a decentralised democracy — power held by communities, not offices — by amending the Constitution, or adopting a new one through a constituent process.",
    points: [
      "A simple majority wins the presidency; rewriting the founding law does not. Most amendments need two-thirds (267), and section 1 and the Bill of Rights need 75% (300).",
    ],
  },
];

/* ---------- parliament 101 ---------- */

export interface BallotRow {
  id: string;
  name: string;
  fills: string;
  seats: string;
  who: string;
  parliament: boolean;
}

export const BALLOTS: BallotRow[] = [
  {
    id: "national",
    name: "National (compensatory)",
    fills: "200 of the 400 National Assembly seats",
    seats: "200",
    who: "Parties only, closed list",
    parliament: true,
  },
  {
    id: "regional",
    name: "Regional",
    fills: "The other 200 National Assembly seats, per province",
    seats: "200",
    who: "Parties + independents",
    parliament: true,
  },
  {
    id: "provincial",
    name: "Provincial",
    fills: "Each province's legislature (Western Cape 42, Gauteng 80)",
    seats: "varies",
    who: "Parties + independents",
    parliament: false,
  },
];

export const PARLIAMENT_NOTES: string[] = [
  "An MP is a member of the National Assembly — the 400-seat house that elects the President. A provincial legislature member is a different office: it elects the Premier and sends each province's ten delegates to the National Council of Provinces.",
  "To contest the National Assembly at all, a party files a national list and at least one regional list. Seats are proportional to the vote, and compensatory seats come off the national list.",
  "Each hero may appear on one list only — national, one regional, or one provincial — but a list carries many heroes, ranked. Rank decides who takes a seat.",
];

/* ---------- the 15% gate ---------- */

export interface RegionSignature {
  region: string;
  seats: number;
  quota: number;
  fifteen: number;
}

/** National Assembly regional seats — 15% signature threshold (2024). */
export const REGION_SIGNATURES: RegionSignature[] = [
  { region: "Eastern Cape", seats: 25, quota: 77713, fifteen: 11657 },
  { region: "Free State", seats: 11, quota: 75602, fifteen: 11340 },
  { region: "Gauteng", seats: 48, quota: 92601, fifteen: 13890 },
  { region: "KwaZulu-Natal", seats: 41, quota: 86967, fifteen: 13045 },
  { region: "Limpopo", seats: 19, quota: 75529, fifteen: 11329 },
  { region: "Mpumalanga", seats: 15, quota: 79499, fifteen: 11924 },
  { region: "North West", seats: 13, quota: 71016, fifteen: 10625 },
  { region: "Northern Cape", seats: 5, quota: 68474, fifteen: 10271 },
  { region: "Western Cape", seats: 23, quota: 88008, fifteen: 13201 },
];

export interface ProvinceSignature {
  province: string;
  seats: number;
  fifteen: number;
}

/** Provincial legislatures — 15% signature threshold (2024). */
export const PROVINCE_SIGNATURES: ProvinceSignature[] = [
  { province: "Eastern Cape", seats: 63, fifteen: 4627 },
  { province: "Free State", seats: 30, fifteen: 4286 },
  { province: "Gauteng", seats: 73, fifteen: 8757 },
  { province: "KwaZulu-Natal", seats: 80, fifteen: 6664 },
  { province: "Limpopo", seats: 49, fifteen: 4357 },
  { province: "Mpumalanga", seats: 30, fifteen: 5886 },
  { province: "North West", seats: 33, fifteen: 4213 },
  { province: "Northern Cape", seats: 30, fifteen: 1920 },
  { province: "Western Cape", seats: 42, fifteen: 7176 },
];

export const GATE_TOTALS = {
  /** Highest regional 15% — the national/regional gate (Gauteng). */
  nationalRegional: 13890,
  /** Sum of all nine provincial 15% figures. */
  allProvinces: 47880,
  /** National/regional + all nine provinces. */
  fullContest: 61770,
};

export interface DepositRow {
  what: string;
  amount: string;
}

export const DEPOSITS: DepositRow[] = [
  { what: "National only", amount: "R200 000" },
  { what: "National + regions", amount: "R200 000 + R25 000 per region" },
  { what: "All national regions", amount: "R300 000" },
  { what: "Per provincial legislature", amount: "R50 000" },
  { what: "Full contest", amount: "R750 000" },
];

export const DEPOSIT_REFUND = "A seat won in the relevant election refunds the deposit.";

export const GATE_STEPS: string[] = [
  "Request the OPA (Online Party Access) form from the Electoral Commission and return it for pre-approval.",
  "Capture signatures of registered voters on the prescribed forms — Appendix 10 for the National Assembly (regional), Appendix 11 for a provincial legislature.",
  "Load the names, identity numbers and signatures onto the Online Candidate Nomination System (OCNS). In 2024 the window ran from 26 January to the 8 March nomination deadline — about 42 days.",
  "Pay the deposits and submit the lists by the deadline. In 2024 the national ballot stood at R200 000; every region and province adds to it.",
];

export const GATE_CALLS: string[] = [
  "Signatures were physical (wet ink) in 2024 — scanned and uploaded, not digital. An ID number is not a signature: the ID is verified against the voters' roll, but the signature itself had to be written.",
  "This is live, litigated ground. The parity challenge and the push for online signatures could change the rule before 2029 — so plan for ink, and watch the reforms.",
];

/* ---------- the 2029 target ---------- */

export interface ThresholdRow {
  goal: string;
  seats: string;
  pct: string;
  votes: string;
}

export const THRESHOLDS: ThresholdRow[] = [
  { goal: "Any seat — represented, PRF, quota-exempt", seats: "1", pct: "0.25%", votes: "about 40 000" },
  { goal: "2029 target — a visible Coalition", seats: "10–15", pct: "2.5–3.75%", votes: "400k–600k" },
  { goal: "Stretch — a serious opposition bloc", seats: "20–25", pct: "5–6%", votes: "800k–1.0m" },
  { goal: "Elect a President (majority)", seats: "201", pct: "50%", votes: "8.06m" },
  { goal: "Amend most of the Constitution (two-thirds)", seats: "267", pct: "66.7%", votes: "10.7m" },
  { goal: "Amend section 1 / the Bill of Rights (75%)", seats: "300", pct: "75%", votes: "12.06m" },
];

export const TARGET_NOTES: string[] = [
  "Seats are proportional to the vote. On 2024 turnout (about 16.08m valid national votes) a seat cost roughly 40 000 votes — so 10–15 seats means about 400 000–600 000 votes (2.5–3.75%).",
  "One seat is the switch that matters: it makes the Party a represented party — public funding through the PRF, parliamentary allowances, a national platform, and exemption from the 15% gate in 2034.",
  "10–15 seats is aspirational but proven: ActionSA and the PA landed 6 and 9 in their first real outings. It gives a real Coalition now, and a growth curve into a 2034 majority.",
];

/* ---------- the slate ---------- */

export interface SlateRow {
  list: string;
  names: string;
  priority: string;
  notes: string;
}

export const SLATE: SlateRow[] = [
  {
    list: "National",
    names: "about 40",
    priority: "Top 15–20 = the core Coalition · Avatar #1",
    notes: "Compensatory seats come off this list — rank the strongest, most committed here.",
  },
  {
    list: "Regional (× 9)",
    names: "about 10 each (about 90)",
    priority: "#1 per region = local anchor",
    notes: "Deepest in the strongholds — Western Cape first, then Gauteng and KwaZulu-Natal.",
  },
  {
    list: "Provincial (× 9)",
    names: "about 10 each (about 90)",
    priority: "#1 per province = local anchor",
    notes: "Anchors the base and feeds each province's ten NCOP delegates.",
  },
  {
    list: "Total",
    names: "about 200 (lean: 130)",
    priority: "20–30 genuine contenders",
    notes: "The rest is depth, coverage and airtime.",
  },
];

export const SLATE_NOTES: string[] = [
  "Voters pick the party, not the person — so extra names never lose. Fielding deeper covers disqualifications or withdrawals, and orders the seat hand-off down the list.",
  "Party Election Broadcasts are allocated 60% by the number of candidates fielded, 25% by seats held, 15% basic — so a fuller slate means more free airtime.",
  "Deposits are paid per list, not per candidate — so additional names on a list cost nothing at the Electoral Commission.",
];

/* ---------- the plan ---------- */

export interface Phase {
  id: string;
  label: string;
  title: string;
  window: string;
  body: string;
  items: string[];
}

export const PHASES: Phase[] = [
  {
    id: "phase-0",
    label: "Phase 0",
    title: "Foundation",
    window: "2026",
    body: "Turn the movement into a legal person that can stand for office.",
    items: [
      "Adopt the Constitution; form the non-profit company.",
      "Register the Party under section 15 ECA for the whole Republic.",
      "Open the bank account; appoint the Guardian of the Treasury.",
      "Hold the founding congress; publish the open ledger.",
      "File the OPA form early to get OCNS access.",
    ],
  },
  {
    id: "phase-1",
    label: "Phase 1",
    title: "Build the machine",
    window: "2026 – 2028",
    body: "Make the party a movement with a platform, a ledger and a bench.",
    items: [
      "Stand up Agencies, Squads and Alliances city by city.",
      "Ship the Platform and the permanent open ledger.",
      "Recruit and vet about 200 heroes for the lists.",
      "Build the fundraising engine and PRF readiness.",
      "Prepare the Party Election Broadcast material.",
    ],
  },
  {
    id: "phase-2",
    label: "Phase 2",
    title: "Ballot access",
    window: "2028 – 2029",
    body: "Clear the 15% gate and get on every ballot the party will contest.",
    items: [
      "Run the signature engine — physical ink, scanned, loaded to OCNS.",
      "Pay the deposits by the nomination deadline.",
      "Submit the national, regional and provincial lists.",
      "Campaign; contest election day.",
    ],
  },
  {
    id: "phase-3",
    label: "Phase 3",
    title: "Seats & a voice",
    window: "2029 – 2034",
    body: "Turn the Coalition into a platform and keep growing.",
    items: [
      "Take the seats; establish the parliamentary Coalition.",
      "Claim PRF funding, committee seats and speaking time.",
      "Use the platform to grow the Agencies and the base.",
    ],
  },
  {
    id: "phase-4",
    label: "Phase 4",
    title: "Majority & the mandate",
    window: "2034",
    body: "Win 201 of 400 and elect the President from the House.",
    items: [
      "Contest for a majority, or a majority coalition.",
      "Elect the Avatar of Awakening as President of the Republic.",
    ],
  },
  {
    id: "phase-5",
    label: "Phase 5",
    title: "Rewrite the rules",
    window: "Beyond 2034",
    body: "Replace centralised power with a decentralised democracy.",
    items: [
      "Build the two-thirds (267) — or 75% (300) — support the amendment requires.",
      "Or convene a constituent process for a new Constitution.",
      "Absorb authority back into the communities it belongs to.",
    ],
  },
];

/* ---------- workstreams ---------- */

export interface Workstream {
  id: string;
  title: string;
  body: string;
}

export const WORKSTREAMS: Workstream[] = [
  { id: "legal", title: "Legal & compliance", body: "NPC, registration, candidate eligibility (section 47), the Electoral Code of Conduct, and the list paperwork." },
  { id: "signatures", title: "Signature machine", body: "The 15% gate: forms, canvassing, verification and OCNS capture — the single biggest operational risk." },
  { id: "pipeline", title: "Candidate pipeline", body: "Recruit, vet and rank about 200 heroes across every list, one list each." },
  { id: "funding", title: "Fundraising & PRF", body: "Donations, disclosure thresholds, and the public funding that follows a seat." },
  { id: "platform", title: "Platform & ledger", body: "The app and the permanent open ledger — the movement's spine and its proof." },
  { id: "ground", title: "Ground campaign", body: "Agencies and Squads turning the base into votes, ward by ward." },
  { id: "media", title: "Media & broadcast", body: "Party Election Broadcasts, earned media, and the national platform." },
];

/* ---------- watch-list & calendar ---------- */

export interface Risk {
  id: string;
  title: string;
  body: string;
}

export const RISKS: Risk[] = [
  { id: "signatures", title: "Signature litigation", body: "Wet-ink versus digital signatures, and the parity challenge, could change the gate before 2029." },
  { id: "law", title: "Electoral law change", body: "Quotas and deposits are recalculated every election; amendments may move the numbers." },
  { id: "turnout", title: "Turnout & coalitions", body: "Lower turnout raises the value of every vote; hung legislatures make a small, disciplined bloc a kingmaker." },
  { id: "threshold", title: "The amendment threshold", body: "The presidency is a simple majority; the rewrite is not. Plan 2034 and the 267–300 bloc as one continuous movement." },
];

export interface CalEvent {
  when: string;
  title: string;
  body: string;
}

export const CALENDAR: CalEvent[] = [
  { when: "Pre-nomination", title: "Open the OPA", body: "Request and return the OPA form for OCNS pre-approval — months ahead." },
  { when: "About 42 days out", title: "OCNS opens", body: "Capture and load signatures and candidates (2024: 26 January to 8 March)." },
  { when: "Nomination deadline", title: "Deposits & lists close", body: "2024: 8 March, 17:00. Late means off the ballot." },
  { when: "Election day", title: "Vote", body: "Three ballots: national, regional, provincial." },
  { when: "After the result", title: "Funding & refunds", body: "Claim PRF funding; a seat refunds the deposit." },
];
