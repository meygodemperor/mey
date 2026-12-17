/**
 * The Roadmap — structured content from the live page: five milestones,
 * Parliament 101, the 15% gate with its 2024 tables, the 2029 target,
 * the slate, the six-phase plan, workstreams and the watch-list calendar.
 * Milestone sequencing follows PLAN.md (platform first).
 */

export interface RoadmapMilestone {
  n: string;
  when: string;
  title: string;
  body: string;
  notes: string[];
}

export const NORTH_STAR: RoadmapMilestone[] = [
  {
    n: "Milestone 1",
    when: "2026",
    title: "Found & register nationally",
    body: "Adopt the Constitution, form the non-profit company, and register the Party under section 15 of the Electoral Commission Act, 51 of 1996, for the entire Republic. (Sequencing note: the Platform ships first — Milestone 2 — registration follows the running machine.)",
    notes: [
      "Registration needs the names and signatures of 1 000 registered voters and a registration fee (about R5 000 in 2024).",
      "Registration is not ballot access — it is the licence to stand.",
    ],
  },
  {
    n: "Milestone 2",
    when: "2026 – 2028",
    title: "Build the platform",
    body: "The Platform comes first: liquid democracy open to the South African public — raise a concern, answer a Call, vote or delegate (to a hero, or your own AI proxy), pass a mandate, execute it in the open, archive everything. Agencies, Alliances and the open ledger grow on the platform — so the campaign is a movement, not a head office.",
    notes: [
      "Party registration (Milestone 1) and slate recruitment follow once the machine is running.",
      "Recruit about 200 vetted heroes for the lists (the lean option is about 130).",
      "Build the signature engine long before the OCNS window opens.",
    ],
  },
  {
    n: "Milestone 3",
    when: "2029",
    title: "Win seats & a national voice",
    body: "Contest the national election and land a real caucus in the National Assembly — the target is 10–15 seats, with a stretch of 20–25.",
    notes: ["Even one seat is the switch: represented, PRF-funded, and exempt from the 15% gate next time."],
  },
  {
    n: "Milestone 4",
    when: "2034",
    title: "Win the majority & the mandate",
    body: "Grow the caucus into a majority of the National Assembly — 201 of 400 votes — and elect the Avatar of Awakening as President from among the members of the House.",
    notes: ["The President is not directly elected: the National Assembly chooses, from its own members, by a majority of the votes cast."],
  },
  {
    n: "Milestone 5",
    when: "Beyond 2034",
    title: "Rewrite the rules",
    body: "Move South Africa to a decentralised democracy — power held by communities, not offices — by amending the Constitution, or adopting a new one through a constituent process.",
    notes: ["A simple majority wins the presidency; rewriting the founding law does not. Most amendments need two-thirds (267), and section 1 and the Bill of Rights need 75% (300)."],
  },
];

export const PARLIAMENT_TABLE: string[][] = [
  ["Ballot", "Fills", "Seats", "Who stands"],
  ["National (compensatory)", "200 of the 400 National Assembly seats", "200", "Parties only, closed list"],
  ["Regional", "The other 200 National Assembly seats, per province", "200", "Parties + independents"],
  ["Provincial", "Each province's legislature (Western Cape 42, Gauteng 80)", "varies", "Parties + independents"],
];

export const PARLIAMENT_NOTES: string[] = [
  "An MP is a member of the National Assembly — the 400-seat house that elects the President. A provincial legislature member is a different office: it elects the Premier and sends each province's ten delegates to the National Council of Provinces.",
  "To contest the National Assembly at all, a party files a national list and at least one regional list. Seats are proportional to the vote, and compensatory seats come off the national list.",
  "Each hero may appear on one list only — national, one regional, or one provincial — but a list carries many heroes, ranked. Rank decides who takes a seat.",
];

export const GATE_STATS: { value: string; label: string }[] = [
  { value: "13 890", label: "National + regional (highest region)" },
  { value: "47 880", label: "All nine provincial 15%s, combined" },
  { value: "61 770", label: "Full national + provincial contest" },
];

export const GATE_REGION_TABLE: string[][] = [
  ["Region", "Seats", "Quota", "15%"],
  ["Eastern Cape", "25", "77 713", "11 657"],
  ["Free State", "11", "75 602", "11 340"],
  ["Gauteng", "48", "92 601", "13 890"],
  ["KwaZulu-Natal", "41", "86 967", "13 045"],
  ["Limpopo", "19", "75 529", "11 329"],
  ["Mpumalanga", "15", "79 499", "11 924"],
  ["North West", "13", "71 016", "10 625"],
  ["Northern Cape", "5", "68 474", "10 271"],
  ["Western Cape", "23", "88 008", "13 201"],
];

export const GATE_PROVINCE_TABLE: string[][] = [
  ["Province", "Seats", "15%"],
  ["Eastern Cape", "63", "4 627"],
  ["Free State", "30", "4 286"],
  ["Gauteng", "73", "8 757"],
  ["KwaZulu-Natal", "80", "6 664"],
  ["Limpopo", "49", "4 357"],
  ["Mpumalanga", "30", "5 886"],
  ["North West", "33", "4 213"],
  ["Northern Cape", "30", "1 920"],
  ["Western Cape", "42", "7 176"],
];

export const GATE_DEPOSIT_TABLE: string[][] = [
  ["Contest", "Amount"],
  ["National only", "R200 000"],
  ["National + regions", "R200 000 + R25 000 per region"],
  ["All national regions", "R300 000"],
  ["Per provincial legislature", "R50 000"],
  ["Full contest", "R750 000"],
];

export const GATE_STEPS: string[] = [
  "Request the OPA (Online Party Access) form from the Electoral Commission and return it for pre-approval.",
  "Capture signatures of registered voters on the prescribed forms — Appendix 10 for the National Assembly (regional), Appendix 11 for a provincial legislature.",
  "Load the names, identity numbers and signatures onto the Online Candidate Nomination System (OCNS). In 2024 the window ran from 26 January to the 8 March nomination deadline — about 42 days.",
  "Pay the deposits and submit the lists by the deadline. In 2024 the national ballot stood at R200 000; every region and province adds to it.",
];

export const TARGET_TABLE: string[][] = [
  ["Goal", "Seats", "% of vote", "Votes (2024 scale)"],
  ["Any seat — represented, PRF, quota-exempt", "1", "0.25%", "about 40 000"],
  ["2029 target — a visible caucus", "10–15", "2.5–3.75%", "400k–600k"],
  ["Stretch — a serious opposition bloc", "20–25", "5–6%", "800k–1.0m"],
  ["Elect a President (majority)", "201", "50%", "8.06m"],
  ["Amend most of the Constitution (two-thirds)", "267", "66.7%", "10.7m"],
  ["Amend section 1 / the Bill of Rights (75%)", "300", "75%", "12.06m"],
];

export const SLATE_TABLE: string[][] = [
  ["List", "Heroes", "Priority", "Notes"],
  ["National", "about 40", "Top 15–20 = the core caucus · Avatar #1", "Compensatory seats come off this list — rank the strongest, most committed here."],
  ["Regional (× 9)", "about 10 each (about 90)", "#1 per region = local anchor", "Deepest in the strongholds — Western Cape first, then Gauteng and KwaZulu-Natal."],
  ["Provincial (× 9)", "about 10 each (about 90)", "#1 per province = local anchor", "Anchors the base and feeds each province's ten NCOP delegates."],
  ["Total", "about 200 (lean: 130)", "20–30 genuine contenders", "The rest is depth, coverage and airtime."],
];

export interface RoadmapPhase {
  phase: string;
  title: string;
  when: string;
  lead: string;
  steps: string[];
}

export const PLAN_PHASES: RoadmapPhase[] = [
  {
    phase: "Phase 0",
    title: "Foundation",
    when: "2026",
    lead: "Turn the movement into a legal person that can stand for office.",
    steps: [
      "Adopt the Constitution; form the non-profit company.",
      "Register the Party under section 15 ECA for the whole Republic.",
      "Open the bank account; appoint the Guardian of the Treasury.",
      "Hold the founding congress; publish the open ledger.",
      "File the OPA form early to get OCNS access.",
    ],
  },
  {
    phase: "Phase 1",
    title: "Build the machine",
    when: "2026 – 2028",
    lead: "Make the party a movement with a platform, a ledger and a bench.",
    steps: [
      "Stand up Agencies, Squads and Alliances city by city.",
      "Ship the Platform and the permanent open ledger.",
      "Recruit and vet about 200 heroes for the lists.",
      "Build the fundraising engine and PRF readiness.",
      "Prepare the Party Election Broadcast material.",
    ],
  },
  {
    phase: "Phase 2",
    title: "Ballot access",
    when: "2028 – 2029",
    lead: "Clear the 15% gate and get on every ballot the party will contest.",
    steps: [
      "Run the signature engine — physical ink, scanned, loaded to OCNS.",
      "Pay the deposits by the nomination deadline.",
      "Submit the national, regional and provincial lists.",
      "Campaign; contest election day.",
    ],
  },
  {
    phase: "Phase 3",
    title: "Seats & a voice",
    when: "2029 – 2034",
    lead: "Turn the caucus into a platform and keep growing.",
    steps: [
      "Take the seats; establish the parliamentary caucus.",
      "Claim PRF funding, committee seats and speaking time.",
      "Use the platform to grow the Agencies and the base.",
    ],
  },
  {
    phase: "Phase 4",
    title: "Majority & the mandate",
    when: "2034",
    lead: "Win 201 of 400 and elect the President from the House.",
    steps: [
      "Contest for a majority, or a majority coalition.",
      "Elect the Avatar of Awakening as President of the Republic.",
    ],
  },
  {
    phase: "Phase 5",
    title: "Rewrite the rules",
    when: "Beyond 2034",
    lead: "Replace centralised power with a decentralised democracy.",
    steps: [
      "Build the two-thirds (267) — or 75% (300) — support the amendment requires.",
      "Or convene a constituent process for a new Constitution.",
      "Absorb authority back into the communities it belongs to.",
    ],
  },
];

export const WORKSTREAMS: { title: string; body: string }[] = [
  { title: "Legal & compliance", body: "NPC, registration, candidate eligibility (section 47), the Electoral Code of Conduct, and the list paperwork." },
  { title: "Signature machine", body: "The 15% gate: forms, canvassing, verification and OCNS capture — the single biggest operational risk." },
  { title: "Candidate pipeline", body: "Recruit, vet and rank about 200 heroes across every list, one list each." },
  { title: "Fundraising & PRF", body: "Donations, disclosure thresholds, and the public funding that follows a seat." },
  { title: "Platform & ledger", body: "The app and the permanent open ledger — the movement's spine and its proof." },
  { title: "Ground campaign", body: "Agencies and Squads turning the base into votes, ward by ward." },
  { title: "Media & broadcast", body: "Party Election Broadcasts, earned media, and the national platform." },
];

export const WATCHLIST: { title: string; body: string }[] = [
  { title: "Signature litigation", body: "Wet-ink versus digital signatures, and the parity challenge, could change the gate before 2029." },
  { title: "Electoral law change", body: "Quotas and deposits are recalculated every election; amendments may move the numbers." },
  { title: "Turnout & coalitions", body: "Lower turnout raises the value of every vote; hung legislatures make a small, disciplined bloc a kingmaker." },
  { title: "The amendment threshold", body: "The presidency is a simple majority; the rewrite is not. Plan 2034 and the 267–300 bloc as one continuous movement." },
];

export const CALENDAR_TABLE: string[][] = [
  ["When", "Step", "What happens"],
  ["Pre-nomination", "Open the OPA", "Request and return the OPA form for OCNS pre-approval — months ahead."],
  ["About 42 days out", "OCNS opens", "Capture and load signatures and candidates (2024: 26 January to 8 March)."],
  ["Nomination deadline", "Deposits & lists close", "2024: 8 March, 17:00. Late means off the ballot."],
  ["Election day", "Vote", "Three ballots: national, regional, provincial."],
  ["After the result", "Funding & refunds", "Claim PRF funding; a seat refunds the deposit."],
];
