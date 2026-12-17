/**
 * The MeyVanguard Constitution — structured content, pulled from the live
 * site: Preamble + Parts I–IX, clauses 1–59 with their numbered items.
 * Rendered from this file, never pasted into JSX. The app runs on the
 * ratified core in constitution-core.ts; this keeps the full text.
 */

export interface ConstitutionClause {
  n: number | null;
  title: string;
  items: string[];
}

export interface ConstitutionPart {
  id: string;
  numeral: string;
  title: string;
  intro: string[];
  clauses: ConstitutionClause[];
}

export const CONSTITUTION_PREAMBLE: string[] = [
  "WE, THE AWAKENED — we don't wait to be rescued. We rise.",
  "For too long we were handed promises instead of power. Blackouts we were told to accept. Taps that run dry. Clinics that stay shut. Leaders who show up for the photo and disappear until the next vote. We were told this was just how it is. It was never how it has to be — and we are done pretending otherwise.",
  "Authority is not a prize to be won. It is a loan from the people, and it gets paid back. Anyone who holds power holds it for us, never over us — and the best among us is the one who works themselves out of a job.",
  "Being a hero isn't a feeling. It's a decision you make every single day — to stand up when it's easier to stay down, to fix what's broken even when no one is watching. And it doesn't stop at our street. It starts here, in the Western Cape, and spreads city by city, country by country, until everyone, everywhere, holds their own power.",
  "AWAKEN. OVERCOME. TRANSCEND."
];

export const CONSTITUTION_PARTS: ConstitutionPart[] = [
  {
    "title": "Identity, Vision & Values",
    "clauses": [
      {
        "n": 1,
        "title": "Name, Abbreviation & Emblem",
        "items": [
          "1. The name of the Party is MeyVanguard, and it shall be used in full in every public and legal use.",
          "2. Its abbreviation is MEYVANGD.",
          "3. Its emblem is the Vanguard sigil, filed in colour with the Electoral Commission.",
          "4. Its colours are the awakening's pink and black.",
          "5. MeyVanguard is a political party registered under section 15 of the Electoral Commission Act, 51 of 1996, for the entire Republic."
        ]
      },
      {
        "n": 2,
        "title": "Legal Personality & Powers",
        "items": [
          "1. MeyVanguard is constituted as a non-profit company with separate legal personality and perpetual succession, and is separately registered as a political party. This Constitution is adopted as the Party's constitution for the purposes of the Electoral Commission Act.",
          "2. The Party may sue and be sued in its own name; own, hold and transfer property; contract; open bank accounts in its own name; receive donations and public funding; and do all lawful things necessary to its vision.",
          "3. This Constitution binds the Party and each hero as a contract.",
          "4. The Party's registered address is 1 Nagenoeg, 13 Weltevreden Street, Bellville, Cape Town, which is its domicilium citandi et executandi.",
          "5. No hero, office-bearer or Avatar is personally liable for the debts of the Party."
        ]
      },
      {
        "n": 3,
        "title": "Definitions & Interpretation",
        "items": [
          "In this Constitution, unless the context requires otherwise:",
          "· absorbed authority means lawful authority the movement has taken up and holds in trust for a community;",
          "· Agency means the base unit of the movement under Clause 12;",
          "· Alliance means a group of Agencies, or a multi-agency project, under Clause 14;",
          "· Community Realm means the people of a community, heroes and non-heroes alike, deciding on absorbed authority;",
          "· Avatar means the founder and benevolent dictator of the Party under Clause 9;",
          "· Hero means one of the Legion;",
          "· open ledger means the public, permanent record of acts, decisions and money;",
          "· Party Realm means the heroes of MeyVanguard deciding on Party matters;",
          "· Platform means the decentralized, open-source decision system under Part V;",
          "· Private Agency means an affiliated organisation under Clause 16;",
          "· Squad means a working team of heroes within an Agency under Clause 14;",
          "· Vanguard means a hero who acts for the movement and has absorbed authority under Clause 15.",
          "Headings are for convenience only and do not affect meaning. The singular includes the plural and vice versa; words of one gender include the others. \"Must\" is obligatory and \"may\" is discretionary. A reference to a law includes its amendments and replacements. Where clauses conflict, the one closest to the Founding Values prevails."
        ]
      },
      {
        "n": 4,
        "title": "The Vision",
        "items": [
          "The vision of MeyVanguard is complete decentralized authority by the people. Every authority affecting a community — political, economic, or otherwise — shall be brought under the power of that community, until distant concentrations of power become redundant. We begin in the Western Cape, then across South Africa, then Africa, then the world; and we move always by lawful and democratic means."
        ]
      },
      {
        "n": 5,
        "title": "Founding Values (entrenched)",
        "items": [
          "1. Every hero — awakening before dogma.",
          "2. Power to the lowest — the ward before the province, the province before the nation.",
          "3. Authority as trust — held for the people, never owned.",
          "4. Many agencies, one awakening — diversity of form, unity of purpose.",
          "5. The open ledger — nothing hidden, nothing hoarded.",
          "6. The leader who makes themselves unnecessary — the duty of redundancy.",
          "7. The movement advances by law, by vote, and by service.",
          "8. No race, no sex, no creed divides the awakened.",
          "9. To found, to join, to leave — association is free."
        ]
      },
      {
        "n": 6,
        "title": "Aims & Objectives",
        "items": [
          "To awaken heroism; to found and grow Agencies, Squads and Alliances; to contest elections and absorb authority by lawful means; to deliver community-owned utilities and open budgets; to devolve power continuously to the people until their offices are redundant; and to carry the awakening outward to the whole world."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART I",
    "id": "part-i"
  },
  {
    "title": "The Avatar of Awakening & the Stewardship of Authority",
    "clauses": [
      {
        "n": 7,
        "title": "The Two Realms",
        "items": [
          "1. The Party recognises two realms: the Party Realm — its heroes, structures, course and vision; and the Community Realm — the people and neighbourhoods it serves, whose decisions belong to them alone.",
          "2. The Party holds authority in the Party Realm only. In the Community Realm it is a steward, not a sovereign: it maintains the system; the authority belongs to the people."
        ]
      },
      {
        "n": 8,
        "title": "Stewardship of Authority",
        "items": [
          "1. The Party owns no public authority. Any authority, office, mandate or influence acquired by the Party or its Vanguards — by election, appointment, contract, community programme or otherwise — is held in trust for the community from which it is drawn.",
          "2. Every Vanguard owes a duty to return that authority to the people, and shall work to make their own office redundant.",
          "3. The Party shall never treat absorbed authority as its property, nor use it to bind the Community Realm to the Party's will.",
          "4. The system through which the people exercise power shall be decentralized and open-source, so that it can be maintained, audited and forked by the people themselves."
        ]
      },
      {
        "n": 9,
        "title": "The Avatar of Awakening",
        "items": [
          "1. The Avatar of Awakening is Annekin Meyburgh, the founder, voice and visionary of the movement, and the benevolent dictator of the Party — over its heroes, its structures and its course.",
          "2. As custodian of the founding vision, the Avatar may:interpret the Founding Values;cast a Vision Veto against any decision of a Party Watch that contradicts those values — the veto is absolute, binding every Party Watch and decision; andappoint and remove interim office-bearers until the first National Conference.",
          "interpret the Founding Values;",
          "cast a Vision Veto against any decision of a Party Watch that contradicts those values — the veto is absolute, binding every Party Watch and decision; and",
          "appoint and remove interim office-bearers until the first National Conference.",
          "3. The Avatar serves for life. The office is not subject to recall, suspension or removal by any Watch of the Party."
        ]
      },
      {
        "n": 10,
        "title": "The Void",
        "items": [
          "1. The office of the Avatar is personal to its founder and does not pass to any other hero — by inheritance, appointment or election.",
          "2. On the death, resignation or permanent incapacity of the Avatar, no successor is chosen and no other Avatar exists.",
          "3. On that day the Party dissolves, and all authority and power it holds is absorbed into the communities it was drawn from. There is no Party after the Avatar — only the system remains."
        ]
      },
      {
        "n": 11,
        "title": "The Avatar's Authority",
        "items": [
          "1. The Avatar holds complete and total authority over the Party and everything relating to it, including this Constitution, and may act alone.",
          "2. In the Community Realm the Avatar is like every other participant — no special authority and no extra weight."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART II",
    "id": "part-ii"
  },
  {
    "title": "Agencies, Squads, Alliances, and the Absorption of Power",
    "clauses": [
      {
        "n": 12,
        "title": "The Agency",
        "items": [
          "1. An Agency is the base unit of the movement: a decentralized, self-governing body of heroes in a defined community, modelled on the hero agencies — a group that goes out into the world to save it.",
          "2. Any hero may found an Agency in any community, with no minimum number of heroes and no permission from any higher structure, by adopting this Constitution and an Agency charter.",
          "3. Each Agency has a name, a defined territory, a Legion roll, and its own open ledger of acts."
        ]
      },
      {
        "n": 13,
        "title": "Rank & Responsibility",
        "items": [
          "1. The heroes of an Agency are ranked — S, A, B, C and below — in the manner of hero rankings.",
          "2. Rank confers responsibility, and feeds the competence factor in a hero's vote weight where the Community Realm applies it. Rank alone does not fix a hero's weight.",
          "3. An Agency has no permanent single leader. Responsibility is distributed across the ranked heroes.",
          "4. An individual campaign or mission may appoint a temporary leader, who is recallable at will and whose mandate ends with the campaign.",
          "5. Rank may be earned and lost according to acts, service and the trust of the heroes; the method of ranking is set on the Platform and recorded openly."
        ]
      },
      {
        "n": 14,
        "title": "Squads & Alliances",
        "items": [
          "1. An Agency may organise Squads — working teams of heroes assembled around a campaign or a shared purpose.",
          "2. A Squad is a Watch of the Agency and holds no public power; its purpose is service and stewardship.",
          "3. An Alliance is a group of Agencies, or a multi-agency project, organised around a shared purpose.",
          "4. An Alliance holds no public power of its own; it pools the acts and resources of its Agencies, and an Agency may belong to an Alliance without losing its autonomy.",
          "5. Squads and Alliances are recorded in the open ledger."
        ]
      },
      {
        "n": 15,
        "title": "The Vanguard",
        "items": [
          "1. A Vanguard is a hero who acts on behalf of the movement and who has actually absorbed authority into the system — a hero proven by acts, not by titles.",
          "2. Every Vanguard is mandated by an Agency and is accountable to it and to the Platform.",
          "3. Every Vanguard owes the duty of redundancy: to transfer authority and capability to the people and to make their own role unnecessary.",
          "4. A Vanguard holding public office holds it in trust under Clause 8."
        ]
      },
      {
        "n": 16,
        "title": "Private Agencies",
        "items": [
          "1. Any organisation — including another political party, company, faith body, club or community group — may affiliate with the movement as a Private Agency.",
          "2. A Private Agency retains its own internal structure, authority and identity, and is not dissolved, merged or absorbed into the Party.",
          "3. Within the Platform a Private Agency is recognised as a pseudo-hero with a rank, solely for integration. It casts no vote of its own; its heroes vote as individuals like everyone else.",
          "4. Its heroes may simultaneously be individual heroes of the movement.",
          "5. A Private Agency holds no public power."
        ]
      },
      {
        "n": 17,
        "title": "Absorption of Power",
        "items": [
          "1. The mission of the movement is to bring every authority affecting a community — beyond the individual — under the power of that community, including authority beyond government.",
          "2. Authority means lawful authority only: public office, mandates, contracts, stewardship of resources, community programmes and lawful influence. It never includes, and the movement shall never claim, any power of arrest, detention, punishment, private court, or taxation not conferred by law.",
          "3. When a Vanguard or Agency absorbs authority, it shall record it in the open ledger and hold it in trust for the community.",
          "4. Authority shall be absorbed only by lawful and democratic means."
        ]
      },
      {
        "n": 18,
        "title": "Expansion & Autonomy",
        "items": [
          "1. The movement grows from the Western Cape outward — across South Africa, then Africa, then the world.",
          "2. Agencies are replicable and independent: any community may found one without the permission of any higher structure.",
          "3. An Agency may fork, exit or disaffiliate from MeyVanguard.",
          "4. No Agency may be dissolved by a higher structure except on defined grounds and with due process."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART III",
    "id": "part-iii"
  },
  {
    "title": "The Legion",
    "clauses": [
      {
        "n": 19,
        "title": "Who May Join",
        "items": [
          "1. The Legion is open to any hero aged 18 or older who accepts this Constitution; heroes aged 14–17 may join as Youth Heroes.",
          "2. Any organisation may affiliate as a Private Agency under Clause 16.",
          "3. No person or organisation shall be refused on the grounds of race, ethnic origin, colour, gender, sex, sexual orientation, age, disability, religion, conscience, belief, culture or language.",
          "4. The Legion is global."
        ]
      },
      {
        "n": 20,
        "title": "Joining",
        "items": [
          "1. A person joins by registering on the Platform and accepting this Constitution in writing. No oath or ritual is required by this Constitution.",
          "2. Every hero is recorded in the roll of the Legion; counts are open, personal data is protected."
        ]
      },
      {
        "n": 21,
        "title": "Categories",
        "items": [
          "1. Hero (18+): full rights.",
          "2. Youth Hero (14–17): may vote in the Community Realm at an age-scaled weight; may not vote in the Party Realm, hold Party office, or stand as a Vanguard until 18.",
          "3. Supporter: a non-voting friend of the movement.",
          "4. Honorary Hero: conferred by the National Conference for exceptional service.",
          "5. Private Agency: an organisational affiliate under Clause 16."
        ]
      },
      {
        "n": 22,
        "title": "Rights of Heroes",
        "items": [
          "Equal vote in the Party Realm; weighted vote in the Community Realm; to delegate and be delegated to; to found an Agency; to stand as a Vanguard; to speak and dissent freely; to information; to due process; and to recall any delegate."
        ]
      },
      {
        "n": 23,
        "title": "Duties of Heroes",
        "items": [
          "To uphold this Constitution and the Founding Values; to serve when called by rank; to keep the duty of redundancy; and to keep the ledger honest."
        ]
      },
      {
        "n": 24,
        "title": "Dues & Good Standing",
        "items": [
          "The Legion is free, with voluntary contribution. A hero is not in good standing only while under a lawful disciplinary suspension."
        ]
      },
      {
        "n": 25,
        "title": "Cessation & Resignation",
        "items": [
          "1. A hero may resign in writing at any time. Resignation does not interrupt a pending disciplinary or recall process.",
          "2. A hero ceases to be of the Legion on standing against an endorsed Vanguard, or on conviction of a serious offence.",
          "3. Belonging to another party is not a ground for leaving the Legion."
        ]
      },
      {
        "n": 26,
        "title": "Open Affiliation",
        "items": [
          "Belonging to multiple parties is permitted and encouraged. Any organisation, including a rival party, may affiliate as a Private Agency. Integration is by absorption, not by surrender of identity."
        ]
      },
      {
        "n": 27,
        "title": "Data & POPIA",
        "items": [
          "The Party is a responsible party under the Protection of Personal Information Act. It appoints an Information Officer, keeps a privacy policy, collects personal information directly from the hero, uses it only for the movement's purposes, secures it, never sells it, and notifies breaches as the law requires."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART IV",
    "id": "part-iv"
  },
  {
    "title": "The Platform & Liquid Democracy",
    "clauses": [
      {
        "n": 28,
        "title": "The Platform as a Constitutional Watch",
        "items": [
          "1. The Platform is the decision engine of the movement and a constitutional Watch of MeyVanguard.",
          "2. It is decentralized, open-source, auditable and forkable.",
          "3. Every binding vote is end-to-end verifiable and independently audited; its source is public."
        ]
      },
      {
        "n": 29,
        "title": "Scope: Absorbed Authority Only",
        "items": [
          "1. The Platform decides only matters of absorbed authority — authority the movement has lawfully taken up and holds in trust for a community: Party decisions, Agency, Squad and Alliance matters, community mandates, stewarded resources, campaigns and programmes.",
          "2. The Platform does not govern, simulate or replace any public election. The ballot is a practice of the state, external to the movement, and is not absorbed until the competent authority lawfully transfers it.",
          "3. Government elections remain governed by the electoral law of the land. Nothing in this Constitution confers, replaces or overrides the public franchise.",
          "4. The Platform keeps an absorption ledger recording every authority absorbed and its scope. Only absorbed authority is votable."
        ]
      },
      {
        "n": 30,
        "title": "Voting Power",
        "items": [
          "1. Party Realm: every hero's vote is equal — one hero, one vote.",
          "2. Community Realm: a resident's vote carries a weight from 1 to 100, default 50, adjusted per issue by:stake and proximity — greater weight for those directly affected, lower for the distant, not applied to international issues;competence and earned rank in the issue's domain;trust, being delegations received on that domain; andage — a hero under 18 holds a base weight equal to their age, rising with each year (a 16-year-old begins at 16).",
          "stake and proximity — greater weight for those directly affected, lower for the distant, not applied to international issues;",
          "competence and earned rank in the issue's domain;",
          "trust, being delegations received on that domain; and",
          "age — a hero under 18 holds a base weight equal to their age, rising with each year (a 16-year-old begins at 16).",
          "3. On a matter reserved to adults, a voter under 18 votes at the minimum weight of 1.",
          "4. For national, continental or global issues, weights are normalised toward equality; local issues remain weighted.",
          "5. Weight is bounded by the range 1–100 only, and is published, open-source and auditable; every voter can see their own weight and its factors.",
          "6. The Avatar votes as an equal in the Party Realm and by the Community rule in the Community Realm."
        ]
      },
      {
        "n": 31,
        "title": "Direct, Delegated and AI Voting",
        "items": [
          "1. Every hero may vote directly on any matter, or delegate their vote.",
          "2. Delegation may be per-issue, per-portfolio, or global.",
          "3. Delegation is transitive and revocable at any time before a vote closes.",
          "4. A hero may delegate to another hero, or to an AI delegate.",
          "5. An AI delegate votes only as the delegating hero directs or as their recorded values require; it must be transparent, inspectable, revocable, and disclosed as an AI. It cannot hold office, cast a Vision Veto, or delegate onward except as its hero directs.",
          "6. No delegation or vote may be bought, sold or traded for any consideration. A breach is misconduct."
        ]
      },
      {
        "n": 32,
        "title": "Quorum, Thresholds & Conflicts",
        "items": [
          "1. Quorum requires both a minimum number of distinct participants and a minimum weighted turnout, set on the Platform.",
          "2. Ordinary decisions pass by simple majority of votes cast; constitutional and entrenched decisions require a supermajority.",
          "3. Unused, cyclic or unreachable votes are recorded as unused and excluded from the denominator.",
          "4. A delegate must disclose interests and recuse on conflicted matters; conflicted weight is abstained or returned."
        ]
      },
      {
        "n": 33,
        "title": "The Community Realm",
        "items": [
          "1. Community decisions are open to residents, whether or not they are heroes; any age may vote, with weight scaled by age.",
          "2. The Party shall never use Party structures to override a Community decision.",
          "3. A Vanguard holding office is bound to implement Community decisions and to record them in the open ledger."
        ]
      },
      {
        "n": 34,
        "title": "Verifiability, Audit & Fork",
        "items": [
          "1. The people may fork the system at any time; a fork requires no Party consent.",
          "2. The Party may not use the Platform to entrench itself or to capture a community."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART V",
    "id": "part-v"
  },
  {
    "title": "Governance & Office-bearers",
    "clauses": [
      {
        "n": 35,
        "title": "The National Conference",
        "items": [
          "1. The National Conference is the full gathering of the heroes and the highest formal Watch of the Party, meeting at least once every two years, and for the first time within twelve months of founding.",
          "2. It receives the Platform's decisions, elects office-bearers, ratifies amendments, adopts the Party's course, and holds the executive to account.",
          "3. Where the Platform has already voted on a matter, the Conference adopts the Platform tally rather than re-deciding it.",
          "4. Delegates are heroes in good standing; quorum, notice and electronic attendance are governed by the Platform."
        ]
      },
      {
        "n": 36,
        "title": "The National Executive Committee",
        "items": [
          "1. The National Executive Committee is the executive Watch of the Party: it administers, implements Platform decisions, manages finance and compliance, and acts between Conferences.",
          "2. It comprises the Avatar, the Guardians under Clause 37, and twelve heroes chosen under Clause 37, with at least half being women and diverse Agencies represented.",
          "3. Heroes are recallable at any time by the process that chose them. There are no term limits.",
          "4. The Committee may not override a Platform decision, a Community decision, or the Founding Values."
        ]
      },
      {
        "n": 37,
        "title": "The Avatar & Guardians",
        "items": [
          "1. Any hero may stand for any office, without permission.",
          "2. Where there is a contest, the candidates and the relevant heroes first seek to resolve it among themselves.",
          "3. If they cannot, the matter is decided by a vote of the community — not the Party alone — in which heroes and key Party figures carry higher weight.",
          "4. The Avatar holds an absolute veto over the outcome of any Party-office appointment, which the Avatar may waive; any exercise of the veto must be reasoned and recorded.",
          "5. Office-bearers hold office without term limit, subject to recall.",
          "6. The offices are:Avatar of Awakening — benevolent dictator; custodian of the vision (Clause 9);Guardian of the Voice — administration; the Party's registered contact person with the Electoral Commission;Guardian of the Treasury — custodian of funds; accounting officer under the Political Party Funding Act;Guardian of the Ledger — keeper of records; guards process and the open ledger.",
          "Avatar of Awakening — benevolent dictator; custodian of the vision (Clause 9);",
          "Guardian of the Voice — administration; the Party's registered contact person with the Electoral Commission;",
          "Guardian of the Treasury — custodian of funds; accounting officer under the Political Party Funding Act;",
          "Guardian of the Ledger — keeper of records; guards process and the open ledger."
        ]
      },
      {
        "n": 38,
        "title": "Decision-making",
        "items": [
          "1. The Platform tally is the source of the Party's decisions.",
          "2. The formal Watches give effect to and record Platform decisions; they may not reverse them.",
          "3. The Vision Veto of the Avatar (Clause 9) applies to the Watches as to all Party decisions.",
          "4. Decisions are recorded in the open ledger."
        ]
      },
      {
        "n": 39,
        "title": "Meetings, Notice & Quorum",
        "items": [
          "Meetings may be held electronically on the Platform; notice, quorum and voting are set on the Platform; decisions are recorded openly."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART VI",
    "id": "part-vi"
  },
  {
    "title": "Candidates, Vanguards in Office, Recall & Discipline",
    "clauses": [
      {
        "n": 40,
        "title": "Who May Stand",
        "items": [
          "1. Any hero in good standing may stand for any office — Party, public, or campaign — without permission.",
          "2. A Vanguard is a hero who has actually absorbed authority into the system (Clause 15). Public-office candidates are endorsed as Vanguards.",
          "3. Endorsement may not be bought, inherited or conferred by rank alone; it is proved by acts."
        ]
      },
      {
        "n": 41,
        "title": "Endorsement & Party Lists",
        "items": [
          "1. A hero declaring candidacy is considered first by their local Agency.",
          "2. Where candidates contest, the heroes first seek to resolve it among themselves; failing that, the community votes, with heroes and key Party figures carrying higher weight.",
          "3. The Avatar holds an absolute veto over any endorsement, waivable and, if used, reasoned and recorded.",
          "4. Party lists for elections are compiled from endorsed Vanguards, ranked by the same process, and shall be diverse in gender, youth and Agency."
        ]
      },
      {
        "n": 42,
        "title": "Vanguards in Office",
        "items": [
          "1. A Vanguard holds office in trust for the people and is bound by Platform and Community decisions.",
          "2. Every Vanguard owes the duty of redundancy — to devolve power and make the office unnecessary.",
          "3. A Vanguard shall act in accordance with Community decisions, except where law, statutory duty or conscience requires otherwise; any departure must be declared, reasoned and recorded in the open ledger.",
          "4. A Vanguard who ceases to be a hero vacates any council seat in terms of section 27 of the Local Government: Municipal Structures Act, 117 of 1998, or the corresponding national or provincial rule."
        ]
      },
      {
        "n": 43,
        "title": "Recall",
        "items": [
          "1. A Party office-bearer may be recalled at any time by the process that appointed them.",
          "2. A public representative may be recalled on a petition of 10% of the relevant community, followed by a community vote; if the representative does not step aside, the Party may remove that hero from the Legion, which vacates the seat by operation of law.",
          "3. Recall is reasoned and recorded; it is not a punishment but the return of a mandate to its owners."
        ]
      },
      {
        "n": 44,
        "title": "Discipline",
        "items": [
          "1. The movement is restorative before it is punitive: discipline exists to awaken, not to cast out.",
          "2. Misconduct includes breach of this Constitution, corruption, betrayal of trust, standing against an endorsed Vanguard, and conviction of a serious offence.",
          "3. Process: written notice, a fair hearing, representation, an impartial panel led by the Guardian of the Ledger with peers, reasons, and an appeal to a community vote.",
          "4. Sanctions, in ascending order: counsel; loss of rank; suspension; removal from office; expulsion as a last resort.",
          "5. A hero charged with a serious criminal offence may be suspended pending the process, but suspension does not by itself remove a public office."
        ]
      },
      {
        "n": 45,
        "title": "Dispute Resolution",
        "items": [
          "1. Heroes resolve disputes among themselves first.",
          "2. Failing that: mediation, then a community vote on the question.",
          "3. Party matters are subject to the veto of the Avatar.",
          "4. No hero is barred from approaching a competent court for urgent relief."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART VII",
    "id": "part-vii"
  },
  {
    "title": "Finance, Stewardship & Compliance",
    "clauses": [
      {
        "n": 46,
        "title": "Funds & Property",
        "items": [
          "1. All Party funds are held in the Party's own name; any public funding received is held in a separate account, as the Political Party Funding Act requires.",
          "2. Party funds are under the full authority of the Avatar, who may direct them — including for personal or anonymous use — save that every movement of Party funds is recorded in the public Party ledger.",
          "3. Community funds are not under the authority of the Avatar; their distribution is decided by community vote, and the treasury logs every movement.",
          "4. Sources are: voluntary contributions, lawful donations, public funding, Legion dues where set, and the proceeds of Party enterprise.",
          "5. On winding-up, assets may not be distributed to heroes, office-bearers, the Avatar or the Guardians, but pass to a body with similar objects or to the community."
        ]
      },
      {
        "n": 47,
        "title": "The Guardian of the Treasury",
        "items": [
          "The Guardian of the Treasury is the Party's accounting officer, custodian of the ledger of money, keeper of records, and the officer answerable to the Electoral Commission on funding. The Guardian serves alongside the Avatar, who holds final authority over Party funds."
        ]
      },
      {
        "n": 48,
        "title": "Financial Statements",
        "items": [
          "1. The Party keeps proper records and prepares annual financial statements within six months of its financial year-end.",
          "2. Those statements are independently audited when the law requires it, filed with the Electoral Commission, and always published on the open ledger.",
          "3. The Party registers with the South African Revenue Service and files its returns, notwithstanding its exemption from income tax as a registered party."
        ]
      },
      {
        "n": 49,
        "title": "Donations & the Open Ledger",
        "items": [
          "1. The Party complies with the Political Party Funding Act, 6 of 2018: it discloses donations above the prescribed threshold, respects the prescribed upper limit, refuses prohibited donations, and reports as the law requires.",
          "2. Beyond the legal minimum, the Party publishes all income and expenditure in the open ledger, by source, amount and purpose.",
          "3. The Party accepts all lawful donations; any vote carrying a possible conflict of interest bears a disclaimer, and any conflict processed is declared."
        ]
      },
      {
        "n": 50,
        "title": "The Ad-Free Stack (entrenched)",
        "items": [
          "1. No advertising of any kind shall ever appear anywhere in the MeyVanguard technology stack. No platform ads, no sponsored feeds, no promoted content; hero data shall never be sold, rented or used for advertising.",
          "2. Individual campaigns and voting sessions may be sponsored, and a sponsor may absorb its power into the community for that session, with the sponsorship declared openly and confined to that campaign or vote.",
          "3. No global or network-wide advertising or sponsorship is ever permitted."
        ]
      },
      {
        "n": 51,
        "title": "The Community Treasury",
        "items": [
          "1. Money is a form of power, and the movement absorbs power for the people. The Platform shall hold a community treasury.",
          "2. Communities vote to direct treasury funds to where they can do the most good.",
          "3. Absorbed wealth and permitted sponsorship flow into the treasury and are distributed by community vote, recorded in the open ledger.",
          "4. The Guardian of the Treasury stewards the treasury but may not spend it without a community vote.",
          "5. The Avatar has no authority over the Community Treasury."
        ]
      },
      {
        "n": 52,
        "title": "Vanguards & Money",
        "items": [
          "1. Vanguards' contribution of public-office remuneration is voluntary.",
          "2. Every Vanguard must publicly declare their income from office and their contributions to the Party and community, recorded in the open ledger."
        ]
      },
      {
        "n": 53,
        "title": "No Misuse of Public Money",
        "items": [
          "Public funding may not defray internal disputes, personal benefit, private business, or any purpose inconsistent with the movement. Every Avatar, Guardian, office-bearer and Vanguard shall declare their interests and recuse where conflicted."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART VIII",
    "id": "part-viii"
  },
  {
    "title": "Amendment, Dissolution & Transitional",
    "clauses": [
      {
        "n": 54,
        "title": "Amendment",
        "items": [
          "1. This Constitution may be amended by the Avatar alone at any time, or on a proposal by the National Conference and adopted at a National Conference by two-thirds of votes cast for ordinary clauses, or three-quarters for entrenched clauses. No hero petition may force an amendment.",
          "2. The entrenched clauses are: the Founding Values (Clause 5); the non-discrimination guarantee (Clause 19(3)); the stewardship of authority (Clause 8); the open-source and fork guarantee (Clauses 28, 34); the ad-free stack (Clause 50); and this amendment clause. Their amendment requires three-quarters plus ratification by a majority of Agencies.",
          "3. Every amendment is subject to the absolute Vision Veto of the Avatar, which endures while the office endures and expires with it; after the death of the Avatar, supermajorities govern alone.",
          "4. An amendment takes effect on adoption and is filed with the Electoral Commission within two months under section 17(3) of the Electoral Commission Act."
        ]
      },
      {
        "n": 55,
        "title": "No Amendment May Capture the Movement",
        "items": [
          "No amendment may close the Platform, remove the right of fork or exit, or convert the Party from steward into sovereign. The Avatar is not bound by this clause."
        ]
      },
      {
        "n": 56,
        "title": "Dissolution",
        "items": [
          "1. The Party may be dissolved only by a special resolution of three-quarters of a National Conference, on ninety days' written notice to all Agencies.",
          "2. On dissolution, after all debts are paid, remaining assets shall not be distributed to any hero or office-bearer, but shall pass to a body with similar objects, or to the community.",
          "3. The Platform, being open-source, is released to the people; a fork of the movement shall always remain available."
        ]
      },
      {
        "n": 57,
        "title": "Dissolution on Success",
        "items": [
          "When the vision is achieved — when authority is fully vested in the people — the Party shall dissolve and return all remaining authority to the people. MeyVanguard exists to make itself unnecessary."
        ]
      },
      {
        "n": 58,
        "title": "Transitional & Founding Provisions",
        "items": [
          "1. This Constitution is adopted at the founding meeting and signed by the founding heroes; the Deed of Foundation is signed by 1 000 registered voters; the Party is registered with the Electoral Commission under section 15 of the Electoral Commission Act, 51 of 1996.",
          "2. Until the first National Conference, the Avatar appoints interim office-bearers and may act to constitute the Party.",
          "3. The first Agencies are recorded on the Platform; the founder, Annekin Meyburgh, is the first and only Avatar of Awakening. There shall be no other Avatar on this platform.",
          "4. The movement grows by stages — Western Cape, then South Africa, then Africa, then the world — each stage recorded in the absorption ledger."
        ]
      },
      {
        "n": 59,
        "title": "Severability & Interpretation",
        "items": [
          "If any clause is held invalid, the rest survives. This Constitution is interpreted in the spirit of the Founding Values; where clauses conflict, the one closer to the values prevails."
        ]
      }
    ],
    "intro": [],
    "numeral": "PART IX",
    "id": "part-ix"
  }
];
