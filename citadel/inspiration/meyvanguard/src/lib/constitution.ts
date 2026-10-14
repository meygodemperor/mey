/**
 * The Constitution of MeyVanguard — structured content for the /constitution page.
 *
 * The canonical prose lives in CONSTITUTION.md; this module is the same text
 * shaped for rendering (anchor ids, ordered sub-clauses, bullets). Keep the two
 * in step when the constitution changes.
 */

export interface ClauseItem {
  /** Optional sub-clause marker, e.g. "1". */
  n?: string;
  text: string;
  /** Nested bullet points. */
  bullets?: string[];
}

export interface Clause {
  id: string;
  title: string;
  lead?: string;
  items?: ClauseItem[];
  paras?: string[];
}

export interface Part {
  id: string;
  label: string;
  title: string;
  clauses: Clause[];
}

export const PREAMBLE: string[] = [
  "WE, THE AWAKENED — we don't wait to be rescued. We rise.",
  "For too long we were handed promises instead of power. Blackouts we were told to accept. Taps that run dry. Clinics that stay shut. Leaders who show up for the photo and disappear until the next vote. We were told this was just how it is. It was never how it has to be — and we are done pretending otherwise.",
  "Authority is not a prize to be won. It is a loan from the people, and it gets paid back. Anyone who holds power holds it for us, never over us — and the best among us is the one who works themselves out of a job.",
  "Being a hero isn't a feeling. It's a decision you make every single day — to stand up when it's easier to stay down, to fix what's broken even when no one is watching. And it doesn't stop at our street. It starts here, in the Western Cape, and spreads city by city, country by country, until everyone, everywhere, holds their own power.",
  "AWAKEN. OVERCOME. TRANSCEND.",
];

export const PARTS: Part[] = [
  {
    id: "part-i",
    label: "Part I",
    title: "Identity, Vision & Values",
    clauses: [
      {
        id: "clause-1",
        title: "Name, Abbreviation & Emblem",
        items: [
          { n: "1", text: "The name of the Party is MeyVanguard, and it shall be used in full in every public and legal use." },
          { n: "2", text: "Its abbreviation is MEYVANGD." },
          { n: "3", text: "Its emblem is the MeyVanguard sigil, filed in colour with the Electoral Commission." },
          { n: "4", text: "Its colours are the awakening's pink and black." },
          { n: "5", text: "MeyVanguard is a political party registered under section 15 of the Electoral Commission Act, 51 of 1996, for the entire Republic." },
        ],
      },
      {
        id: "clause-2",
        title: "Legal Personality & Powers",
        items: [
          { n: "1", text: "MeyVanguard is constituted as a non-profit company with separate legal personality and perpetual succession, and is separately registered as a political party. This Constitution is adopted as the Party's constitution for the purposes of the Electoral Commission Act." },
          { n: "2", text: "The Party may sue and be sued in its own name; own, hold and transfer property; contract; open bank accounts in its own name; receive donations and public funding; and do all lawful things necessary to its vision." },
          { n: "3", text: "This Constitution binds the Party and each hero as a contract." },
          { n: "4", text: "The Party's registered address is 1 Nagenoeg, 13 Weltevreden Street, Bellville, Cape Town, which is its domicilium citandi et executandi." },
          { n: "5", text: "No hero, office-bearer or Avatar is personally liable for the debts of the Party." },
        ],
      },
      {
        id: "clause-3",
        title: "Definitions & Interpretation",
        lead: "In this Constitution, unless the context requires otherwise:",
        items: [
          { text: "absorbed authority means lawful authority the movement has taken up and holds in trust for a community;" },
          { text: "Agency means the base unit of the movement under Clause 12;" },
          { text: "Alliance means a group of Agencies, or a multi-agency project, under Clause 14;" },
          { text: "Community Realm means the people of a community, heroes and non-heroes alike, deciding on absorbed authority;" },
          { text: "Avatar means the founder and benevolent dictator of the Party under Clause 9;" },
          { text: "Hero means one of the Legion;" },
          { text: "open ledger means the public, permanent record of acts, decisions and money;" },
          { text: "Party Realm means the heroes of MeyVanguard deciding on Party matters;" },
          { text: "Platform means the decentralized, open-source decision system under Part V;" },
          { text: "Private Agency means an affiliated organisation under Clause 16;" },
          { text: "Squad means a working team of heroes within an Agency under Clause 14;" },
          { text: "MeyVanguard means a hero who acts for the movement and has absorbed authority under Clause 15." },
        ],
        paras: [
          "Headings are for convenience only and do not affect meaning. The singular includes the plural and vice versa; words of one gender include the others. \"Must\" is obligatory and \"may\" is discretionary. A reference to a law includes its amendments and replacements. Where clauses conflict, the one closest to the Founding Values prevails.",
        ],
      },
      {
        id: "clause-4",
        title: "The Vision",
        paras: [
          "The vision of MeyVanguard is complete decentralized authority by the people. Every authority affecting a community — political, economic, or otherwise — shall be brought under the power of that community, until distant concentrations of power become redundant. We begin in the Western Cape, then across South Africa, then Africa, then the world; and we move always by lawful and democratic means.",
        ],
      },
      {
        id: "clause-5",
        title: "Founding Values (entrenched)",
        items: [
          { n: "1", text: "Every hero — awakening before dogma." },
          { n: "2", text: "Power to the lowest — the ward before the province, the province before the nation." },
          { n: "3", text: "Authority as trust — held for the people, never owned." },
          { n: "4", text: "Many agencies, one awakening — diversity of form, unity of purpose." },
          { n: "5", text: "The open ledger — nothing hidden, nothing hoarded." },
          { n: "6", text: "The leader who makes themselves unnecessary — the duty of redundancy." },
          { n: "7", text: "The movement advances by law, by vote, and by service." },
          { n: "8", text: "No race, no sex, no creed divides the awakened." },
          { n: "9", text: "To found, to join, to leave — association is free." },
        ],
      },
      {
        id: "clause-6",
        title: "Aims & Objectives",
        paras: [
          "To awaken heroism; to found and grow Agencies, Squads and Alliances; to contest elections and absorb authority by lawful means; to deliver community-owned utilities and open budgets; to devolve power continuously to the people until their offices are redundant; and to carry the awakening outward to the whole world.",
        ],
      },
    ],
  },
  {
    id: "part-ii",
    label: "Part II",
    title: "The Avatar of Awakening & the Stewardship of Authority",
    clauses: [
      {
        id: "clause-7",
        title: "The Two Realms",
        items: [
          { n: "1", text: "The Party recognises two realms: the Party Realm — its heroes, structures, course and vision; and the Community Realm — the people and neighbourhoods it serves, whose decisions belong to them alone." },
          { n: "2", text: "The Party holds authority in the Party Realm only. In the Community Realm it is a steward, not a sovereign: it maintains the system; the authority belongs to the people." },
        ],
      },
      {
        id: "clause-8",
        title: "Stewardship of Authority",
        items: [
          { n: "1", text: "The Party owns no public authority. Any authority, office, mandate or influence acquired by the Party or its MeyVanguards — by election, appointment, contract, community programme or otherwise — is held in trust for the community from which it is drawn." },
          { n: "2", text: "Every MeyVanguard owes a duty to return that authority to the people, and shall work to make their own office redundant." },
          { n: "3", text: "The Party shall never treat absorbed authority as its property, nor use it to bind the Community Realm to the Party's will." },
          { n: "4", text: "The system through which the people exercise power shall be decentralized and open-source, so that it can be maintained, audited and forked by the people themselves." },
        ],
      },
      {
        id: "clause-9",
        title: "The Avatar of Awakening",
        items: [
          { n: "1", text: "The Avatar of Awakening is Annekin Meyburgh, the founder, voice and visionary of the movement, and the benevolent dictator of the Party — over its heroes, its structures and its course." },
          {
            n: "2",
            text: "As custodian of the founding vision, the Avatar may:",
            bullets: [
              "interpret the Founding Values;",
              "cast a Vision Veto against any decision of a Party Watch that contradicts those values — the veto is absolute, binding every Party Watch and decision; and",
              "appoint and remove interim office-bearers until the first National Conference.",
            ],
          },
          { n: "3", text: "The Avatar serves for life. The office is not subject to recall, suspension or removal by any Watch of the Party." },
        ],
      },
      {
        id: "clause-10",
        title: "The Void",
        items: [
          { n: "1", text: "The office of the Avatar is personal to its founder and does not pass to any other hero — by inheritance, appointment or election." },
          { n: "2", text: "On the death, resignation or permanent incapacity of the Avatar, no successor is chosen and no other Avatar exists." },
          { n: "3", text: "On that day the Party dissolves, and all authority and power it holds is absorbed into the communities it was drawn from. There is no Party after the Avatar — only the system remains." },
        ],
      },
      {
        id: "clause-11",
        title: "The Avatar's Authority",
        items: [
          { n: "1", text: "The Avatar holds complete and total authority over the Party and everything relating to it, including this Constitution, and may act alone." },
          { n: "2", text: "In the Community Realm the Avatar is like every other participant — no special authority and no extra weight." },
        ],
      },
    ],
  },
  {
    id: "part-iii",
    label: "Part III",
    title: "Agencies, Squads, Alliances, and the Absorption of Power",
    clauses: [
      {
        id: "clause-12",
        title: "The Agency",
        items: [
          { n: "1", text: "An Agency is the base unit of the movement: a decentralized, self-governing body of heroes in a defined community, modelled on the hero agencies — a group that goes out into the world to save it." },
          { n: "2", text: "Any hero may found an Agency in any community, with no minimum number of heroes and no permission from any higher structure, by adopting this Constitution and an Agency charter." },
          { n: "3", text: "Each Agency has a name, a defined territory, a Legion roll, and its own open ledger of acts." },
        ],
      },
      {
        id: "clause-13",
        title: "Rank & Responsibility",
        items: [
          { n: "1", text: "The heroes of an Agency are ranked — S, A, B, C and below — in the manner of hero rankings." },
          { n: "2", text: "Rank confers responsibility, and feeds the competence factor in a hero's vote weight where the Community Realm applies it. Rank alone does not fix a hero's weight." },
          { n: "3", text: "An Agency has no permanent single leader. Responsibility is distributed across the ranked heroes." },
          { n: "4", text: "An individual campaign or mission may appoint a temporary leader, who is recallable at will and whose mandate ends with the campaign." },
          { n: "5", text: "Rank may be earned and lost according to acts, service and the trust of the heroes; the method of ranking is set on the Platform and recorded openly." },
        ],
      },
      {
        id: "clause-14",
        title: "Squads & Alliances",
        items: [
          { n: "1", text: "An Agency may organise Squads — working teams of heroes assembled around a campaign or a shared purpose." },
          { n: "2", text: "A Squad is a Watch of the Agency and holds no public power; its purpose is service and stewardship." },
          { n: "3", text: "An Alliance is a group of Agencies, or a multi-agency project, organised around a shared purpose." },
          { n: "4", text: "An Alliance holds no public power of its own; it pools the acts and resources of its Agencies, and an Agency may belong to an Alliance without losing its autonomy." },
          { n: "5", text: "Squads and Alliances are recorded in the open ledger." },
        ],
      },
      {
        id: "clause-15",
        title: "The MeyVanguard",
        items: [
          { n: "1", text: "A MeyVanguard is a hero who acts on behalf of the movement and who has actually absorbed authority into the system — a hero proven by acts, not by titles." },
          { n: "2", text: "Every MeyVanguard is mandated by an Agency and is accountable to it and to the Platform." },
          { n: "3", text: "Every MeyVanguard owes the duty of redundancy: to transfer authority and capability to the people and to make their own role unnecessary." },
          { n: "4", text: "A MeyVanguard holding public office holds it in trust under Clause 8." },
        ],
      },
      {
        id: "clause-16",
        title: "Private Agencies",
        items: [
          { n: "1", text: "Any organisation — including another political party, company, faith body, club or community group — may affiliate with the movement as a Private Agency." },
          { n: "2", text: "A Private Agency retains its own internal structure, authority and identity, and is not dissolved, merged or absorbed into the Party." },
          { n: "3", text: "Within the Platform a Private Agency is recognised as a pseudo-hero with a rank, solely for integration. It casts no vote of its own; its heroes vote as individuals like everyone else." },
          { n: "4", text: "Its heroes may simultaneously be individual heroes of the movement." },
          { n: "5", text: "A Private Agency holds no public power." },
        ],
      },
      {
        id: "clause-17",
        title: "Absorption of Power",
        items: [
          { n: "1", text: "The mission of the movement is to bring every authority affecting a community — beyond the individual — under the power of that community, including authority beyond government." },
          { n: "2", text: "Authority means lawful authority only: public office, mandates, contracts, stewardship of resources, community programmes and lawful influence. It never includes, and the movement shall never claim, any power of arrest, detention, punishment, private court, or taxation not conferred by law." },
          { n: "3", text: "When a MeyVanguard or Agency absorbs authority, it shall record it in the open ledger and hold it in trust for the community." },
          { n: "4", text: "Authority shall be absorbed only by lawful and democratic means." },
        ],
      },
      {
        id: "clause-18",
        title: "Expansion & Autonomy",
        items: [
          { n: "1", text: "The movement grows from the Western Cape outward — across South Africa, then Africa, then the world." },
          { n: "2", text: "Agencies are replicable and independent: any community may found one without the permission of any higher structure." },
          { n: "3", text: "An Agency may fork, exit or disaffiliate from MeyVanguard." },
          { n: "4", text: "No Agency may be dissolved by a higher structure except on defined grounds and with due process." },
        ],
      },
    ],
  },
  {
    id: "part-iv",
    label: "Part IV",
    title: "The Legion",
    clauses: [
      {
        id: "clause-19",
        title: "Who May Join",
        items: [
          { n: "1", text: "The Legion is open to any hero aged 18 or older who accepts this Constitution; heroes aged 14–17 may join as Youth Heroes." },
          { n: "2", text: "Any organisation may affiliate as a Private Agency under Clause 16." },
          { n: "3", text: "No person or organisation shall be refused on the grounds of race, ethnic origin, colour, gender, sex, sexual orientation, age, disability, religion, conscience, belief, culture or language." },
          { n: "4", text: "The Legion is global." },
        ],
      },
      {
        id: "clause-20",
        title: "Joining",
        items: [
          { n: "1", text: "A person joins by registering on the Platform and accepting this Constitution in writing. No oath or ritual is required by this Constitution." },
          { n: "2", text: "Every hero is recorded in the roll of the Legion; counts are open, personal data is protected." },
        ],
      },
      {
        id: "clause-21",
        title: "Categories",
        items: [
          { n: "1", text: "Hero (18+): full rights." },
          { n: "2", text: "Youth Hero (14–17): may vote in the Community Realm at an age-scaled weight; may not vote in the Party Realm, hold Party office, or stand as a MeyVanguard until 18." },
          { n: "3", text: "Supporter: a non-voting friend of the movement." },
          { n: "4", text: "Honorary Hero: conferred by the National Conference for exceptional service." },
          { n: "5", text: "Private Agency: an organisational affiliate under Clause 16." },
        ],
      },
      {
        id: "clause-22",
        title: "Rights of Heroes",
        paras: [
          "Equal vote in the Party Realm; weighted vote in the Community Realm; to delegate and be delegated to; to found an Agency; to stand as a MeyVanguard; to speak and dissent freely; to information; to due process; and to recall any delegate.",
        ],
      },
      {
        id: "clause-23",
        title: "Duties of Heroes",
        paras: [
          "To uphold this Constitution and the Founding Values; to serve when called by rank; to keep the duty of redundancy; and to keep the ledger honest.",
        ],
      },
      {
        id: "clause-24",
        title: "Dues & Good Standing",
        paras: [
          "The Legion is free, with voluntary contribution. A hero is not in good standing only while under a lawful disciplinary suspension.",
        ],
      },
      {
        id: "clause-25",
        title: "Cessation & Resignation",
        items: [
          { n: "1", text: "A hero may resign in writing at any time. Resignation does not interrupt a pending disciplinary or recall process." },
          { n: "2", text: "A hero ceases to be of the Legion on standing against an endorsed MeyVanguard, or on conviction of a serious offence." },
          { n: "3", text: "Belonging to another party is not a ground for leaving the Legion." },
        ],
      },
      {
        id: "clause-26",
        title: "Open Affiliation",
        paras: [
          "Belonging to multiple parties is permitted and encouraged. Any organisation, including a rival party, may affiliate as a Private Agency. Integration is by absorption, not by surrender of identity.",
        ],
      },
      {
        id: "clause-27",
        title: "Data & POPIA",
        paras: [
          "The Party is a responsible party under the Protection of Personal Information Act. It appoints an Information Officer, keeps a privacy policy, collects personal information directly from the hero, uses it only for the movement's purposes, secures it, never sells it, and notifies breaches as the law requires.",
        ],
      },
    ],
  },
  {
    id: "part-v",
    label: "Part V",
    title: "The Platform & Liquid Democracy",
    clauses: [
      {
        id: "clause-28",
        title: "The Platform as a Constitutional Watch",
        items: [
          { n: "1", text: "The Platform is the decision engine of the movement and a constitutional Watch of MeyVanguard." },
          { n: "2", text: "It is decentralized, open-source, auditable and forkable." },
          { n: "3", text: "Every binding vote is end-to-end verifiable and independently audited; its source is public." },
        ],
      },
      {
        id: "clause-29",
        title: "Scope: Absorbed Authority Only",
        items: [
          { n: "1", text: "The Platform decides only matters of absorbed authority — authority the movement has lawfully taken up and holds in trust for a community: Party decisions, Agency, Squad and Alliance matters, community mandates, stewarded resources, campaigns and programmes." },
          { n: "2", text: "The Platform does not govern, simulate or replace any public election. The ballot is a practice of the state, external to the movement, and is not absorbed until the competent authority lawfully transfers it." },
          { n: "3", text: "Government elections remain governed by the electoral law of the land. Nothing in this Constitution confers, replaces or overrides the public franchise." },
          { n: "4", text: "The Platform keeps an absorption ledger recording every authority absorbed and its scope. Only absorbed authority is votable." },
        ],
      },
      {
        id: "clause-30",
        title: "Voting Power",
        items: [
          { n: "1", text: "Party Realm: every hero's vote is equal — one hero, one vote." },
          {
            n: "2",
            text: "Community Realm: a resident's vote carries a weight from 1 to 100, default 50, adjusted per issue by:",
            bullets: [
              "stake and proximity — greater weight for those directly affected, lower for the distant, not applied to international issues;",
              "competence and earned rank in the issue's domain;",
              "trust, being delegations received on that domain; and",
              "age — a hero under 18 holds a base weight equal to their age, rising with each year (a 16-year-old begins at 16).",
            ],
          },
          { n: "3", text: "On a matter reserved to adults, a voter under 18 votes at the minimum weight of 1." },
          { n: "4", text: "For national, continental or global issues, weights are normalised toward equality; local issues remain weighted." },
          { n: "5", text: "Weight is bounded by the range 1–100 only, and is published, open-source and auditable; every voter can see their own weight and its factors." },
          { n: "6", text: "The Avatar votes as an equal in the Party Realm and by the Community rule in the Community Realm." },
        ],
      },
      {
        id: "clause-31",
        title: "Direct, Delegated and AI Voting",
        items: [
          { n: "1", text: "Every hero may vote directly on any matter, or delegate their vote." },
          { n: "2", text: "Delegation may be per-issue, per-portfolio, or global." },
          { n: "3", text: "Delegation is transitive and revocable at any time before a vote closes." },
          { n: "4", text: "A hero may delegate to another hero, or to an AI delegate." },
          { n: "5", text: "An AI delegate votes only as the delegating hero directs or as their recorded values require; it must be transparent, inspectable, revocable, and disclosed as an AI. It cannot hold office, cast a Vision Veto, or delegate onward except as its hero directs." },
          { n: "6", text: "No delegation or vote may be bought, sold or traded for any consideration. A breach is misconduct." },
        ],
      },
      {
        id: "clause-32",
        title: "Quorum, Thresholds & Conflicts",
        items: [
          { n: "1", text: "Quorum requires both a minimum number of distinct participants and a minimum weighted turnout, set on the Platform." },
          { n: "2", text: "Ordinary decisions pass by simple majority of votes cast; constitutional and entrenched decisions require a supermajority." },
          { n: "3", text: "Unused, cyclic or unreachable votes are recorded as unused and excluded from the denominator." },
          { n: "4", text: "A delegate must disclose interests and recuse on conflicted matters; conflicted weight is abstained or returned." },
        ],
      },
      {
        id: "clause-33",
        title: "The Community Realm",
        items: [
          { n: "1", text: "Community decisions are open to residents, whether or not they are heroes; any age may vote, with weight scaled by age." },
          { n: "2", text: "The Party shall never use Party structures to override a Community decision." },
          { n: "3", text: "A MeyVanguard holding office is bound to implement Community decisions and to record them in the open ledger." },
        ],
      },
      {
        id: "clause-34",
        title: "Verifiability, Audit & Fork",
        items: [
          { n: "1", text: "The people may fork the system at any time; a fork requires no Party consent." },
          { n: "2", text: "The Party may not use the Platform to entrench itself or to capture a community." },
        ],
      },
    ],
  },
  {
    id: "part-vi",
    label: "Part VI",
    title: "Governance & Office-bearers",
    clauses: [
      {
        id: "clause-35",
        title: "The National Conference",
        items: [
          { n: "1", text: "The National Conference is the full gathering of the heroes and the highest formal Watch of the Party, meeting at least once every two years, and for the first time within twelve months of founding." },
          { n: "2", text: "It receives the Platform's decisions, elects office-bearers, ratifies amendments, adopts the Party's course, and holds the executive to account." },
          { n: "3", text: "Where the Platform has already voted on a matter, the Conference adopts the Platform tally rather than re-deciding it." },
          { n: "4", text: "Delegates are heroes in good standing; quorum, notice and electronic attendance are governed by the Platform." },
        ],
      },
      {
        id: "clause-36",
        title: "The National Executive Committee",
        items: [
          { n: "1", text: "The National Executive Committee is the executive Watch of the Party: it administers, implements Platform decisions, manages finance and compliance, and acts between Conferences." },
          { n: "2", text: "It comprises the Avatar, the Guardians under Clause 37, and twelve heroes chosen under Clause 37, with at least half being women and diverse Agencies represented." },
          { n: "3", text: "Heroes are recallable at any time by the process that chose them. There are no term limits." },
          { n: "4", text: "The Committee may not override a Platform decision, a Community decision, or the Founding Values." },
        ],
      },
      {
        id: "clause-37",
        title: "The Avatar & Guardians",
        items: [
          { n: "1", text: "Any hero may stand for any office, without permission." },
          { n: "2", text: "Where there is a contest, the candidates and the relevant heroes first seek to resolve it among themselves." },
          { n: "3", text: "If they cannot, the matter is decided by a vote of the community — not the Party alone — in which heroes and key Party figures carry higher weight." },
          { n: "4", text: "The Avatar holds an absolute veto over the outcome of any Party-office appointment, which the Avatar may waive; any exercise of the veto must be reasoned and recorded." },
          { n: "5", text: "Office-bearers hold office without term limit, subject to recall." },
          {
            n: "6",
            text: "The offices are:",
            bullets: [
              "Avatar of Awakening — benevolent dictator; custodian of the vision (Clause 9);",
              "Guardian of the Voice — administration; the Party's registered contact person with the Electoral Commission;",
              "Guardian of the Treasury — custodian of funds; accounting officer under the Political Party Funding Act;",
              "Guardian of the Ledger — keeper of records; guards process and the open ledger.",
            ],
          },
        ],
      },
      {
        id: "clause-38",
        title: "Decision-making",
        items: [
          { n: "1", text: "The Platform tally is the source of the Party's decisions." },
          { n: "2", text: "The formal Watches give effect to and record Platform decisions; they may not reverse them." },
          { n: "3", text: "The Vision Veto of the Avatar (Clause 9) applies to the Watches as to all Party decisions." },
          { n: "4", text: "Decisions are recorded in the open ledger." },
        ],
      },
      {
        id: "clause-39",
        title: "Meetings, Notice & Quorum",
        paras: [
          "Meetings may be held electronically on the Platform; notice, quorum and voting are set on the Platform; decisions are recorded openly.",
        ],
      },
    ],
  },
  {
    id: "part-vii",
    label: "Part VII",
    title: "Candidates, MeyVanguards in Office, Recall & Discipline",
    clauses: [
      {
        id: "clause-40",
        title: "Who May Stand",
        items: [
          { n: "1", text: "Any hero in good standing may stand for any office — Party, public, or campaign — without permission." },
          { n: "2", text: "A MeyVanguard is a hero who has actually absorbed authority into the system (Clause 15). Public-office candidates are endorsed as MeyVanguards." },
          { n: "3", text: "Endorsement may not be bought, inherited or conferred by rank alone; it is proved by acts." },
        ],
      },
      {
        id: "clause-41",
        title: "Endorsement & Party Lists",
        items: [
          { n: "1", text: "A hero declaring candidacy is considered first by their local Agency." },
          { n: "2", text: "Where candidates contest, the heroes first seek to resolve it among themselves; failing that, the community votes, with heroes and key Party figures carrying higher weight." },
          { n: "3", text: "The Avatar holds an absolute veto over any endorsement, waivable and, if used, reasoned and recorded." },
          { n: "4", text: "Party lists for elections are compiled from endorsed MeyVanguards, ranked by the same process, and shall be diverse in gender, youth and Agency." },
        ],
      },
      {
        id: "clause-42",
        title: "MeyVanguards in Office",
        items: [
          { n: "1", text: "A MeyVanguard holds office in trust for the people and is bound by Platform and Community decisions." },
          { n: "2", text: "Every MeyVanguard owes the duty of redundancy — to devolve power and make the office unnecessary." },
          { n: "3", text: "A MeyVanguard shall act in accordance with Community decisions, except where law, statutory duty or conscience requires otherwise; any departure must be declared, reasoned and recorded in the open ledger." },
          { n: "4", text: "A MeyVanguard who ceases to be a hero vacates any council seat in terms of section 27 of the Local Government: Municipal Structures Act, 117 of 1998, or the corresponding national or provincial rule." },
        ],
      },
      {
        id: "clause-43",
        title: "Recall",
        items: [
          { n: "1", text: "A Party office-bearer may be recalled at any time by the process that appointed them." },
          { n: "2", text: "A public representative may be recalled on a petition of 10% of the relevant community, followed by a community vote; if the representative does not step aside, the Party may remove that hero from the Legion, which vacates the seat by operation of law." },
          { n: "3", text: "Recall is reasoned and recorded; it is not a punishment but the return of a mandate to its owners." },
        ],
      },
      {
        id: "clause-44",
        title: "Discipline",
        items: [
          { n: "1", text: "The movement is restorative before it is punitive: discipline exists to awaken, not to cast out." },
          { n: "2", text: "Misconduct includes breach of this Constitution, corruption, betrayal of trust, standing against an endorsed MeyVanguard, and conviction of a serious offence." },
          { n: "3", text: "Process: written notice, a fair hearing, representation, an impartial panel led by the Guardian of the Ledger with peers, reasons, and an appeal to a community vote." },
          { n: "4", text: "Sanctions, in ascending order: counsel; loss of rank; suspension; removal from office; expulsion as a last resort." },
          { n: "5", text: "A hero charged with a serious criminal offence may be suspended pending the process, but suspension does not by itself remove a public office." },
        ],
      },
      {
        id: "clause-45",
        title: "Dispute Resolution",
        items: [
          { n: "1", text: "Heroes resolve disputes among themselves first." },
          { n: "2", text: "Failing that: mediation, then a community vote on the question." },
          { n: "3", text: "Party matters are subject to the veto of the Avatar." },
          { n: "4", text: "No hero is barred from approaching a competent court for urgent relief." },
        ],
      },
    ],
  },
  {
    id: "part-viii",
    label: "Part VIII",
    title: "Finance, Stewardship & Compliance",
    clauses: [
      {
        id: "clause-46",
        title: "Funds & Property",
        items: [
          { n: "1", text: "All Party funds are held in the Party's own name; any public funding received is held in a separate account, as the Political Party Funding Act requires." },
          { n: "2", text: "Party funds are under the full authority of the Avatar, who may direct them — including for personal or anonymous use — save that every movement of Party funds is recorded in the public Party ledger." },
          { n: "3", text: "Community funds are not under the authority of the Avatar; their distribution is decided by community vote, and the treasury logs every movement." },
          { n: "4", text: "Sources are: voluntary contributions, lawful donations, public funding, Legion dues where set, and the proceeds of Party enterprise." },
          { n: "5", text: "On winding-up, assets may not be distributed to heroes, office-bearers, the Avatar or the Guardians, but pass to a body with similar objects or to the community." },
        ],
      },
      {
        id: "clause-47",
        title: "The Guardian of the Treasury",
        paras: [
          "The Guardian of the Treasury is the Party's accounting officer, custodian of the ledger of money, keeper of records, and the officer answerable to the Electoral Commission on funding. The Guardian serves alongside the Avatar, who holds final authority over Party funds.",
        ],
      },
      {
        id: "clause-48",
        title: "Financial Statements",
        items: [
          { n: "1", text: "The Party keeps proper records and prepares annual financial statements within six months of its financial year-end." },
          { n: "2", text: "Those statements are independently audited when the law requires it, filed with the Electoral Commission, and always published on the open ledger." },
          { n: "3", text: "The Party registers with the South African Revenue Service and files its returns, notwithstanding its exemption from income tax as a registered party." },
        ],
      },
      {
        id: "clause-49",
        title: "Donations & the Open Ledger",
        items: [
          { n: "1", text: "The Party complies with the Political Party Funding Act, 6 of 2018: it discloses donations above the prescribed threshold, respects the prescribed upper limit, refuses prohibited donations, and reports as the law requires." },
          { n: "2", text: "Beyond the legal minimum, the Party publishes all income and expenditure in the open ledger, by source, amount and purpose." },
          { n: "3", text: "The Party accepts all lawful donations; any vote carrying a possible conflict of interest bears a disclaimer, and any conflict processed is declared." },
        ],
      },
      {
        id: "clause-50",
        title: "The Ad-Free Stack (entrenched)",
        items: [
          { n: "1", text: "No advertising of any kind shall ever appear anywhere in the MeyVanguard technology stack. No platform ads, no sponsored feeds, no promoted content; hero data shall never be sold, rented or used for advertising." },
          { n: "2", text: "Individual campaigns and voting sessions may be sponsored, and a sponsor may absorb its power into the community for that session, with the sponsorship declared openly and confined to that campaign or vote." },
          { n: "3", text: "No global or network-wide advertising or sponsorship is ever permitted." },
        ],
      },
      {
        id: "clause-51",
        title: "The Community Treasury",
        items: [
          { n: "1", text: "Money is a form of power, and the movement absorbs power for the people. The Platform shall hold a community treasury." },
          { n: "2", text: "Communities vote to direct treasury funds to where they can do the most good." },
          { n: "3", text: "Absorbed wealth and permitted sponsorship flow into the treasury and are distributed by community vote, recorded in the open ledger." },
          { n: "4", text: "The Guardian of the Treasury stewards the treasury but may not spend it without a community vote." },
          { n: "5", text: "The Avatar has no authority over the Community Treasury." },
        ],
      },
      {
        id: "clause-52",
        title: "MeyVanguards & Money",
        items: [
          { n: "1", text: "MeyVanguards' contribution of public-office remuneration is voluntary." },
          { n: "2", text: "Every MeyVanguard must publicly declare their income from office and their contributions to the Party and community, recorded in the open ledger." },
        ],
      },
      {
        id: "clause-53",
        title: "No Misuse of Public Money",
        paras: [
          "Public funding may not defray internal disputes, personal benefit, private business, or any purpose inconsistent with the movement. Every Avatar, Guardian, office-bearer and MeyVanguard shall declare their interests and recuse where conflicted.",
        ],
      },
    ],
  },
  {
    id: "part-ix",
    label: "Part IX",
    title: "Amendment, Dissolution & Transitional",
    clauses: [
      {
        id: "clause-54",
        title: "Amendment",
        items: [
          { n: "1", text: "This Constitution may be amended by the Avatar alone at any time, or on a proposal by the National Conference and adopted at a National Conference by two-thirds of votes cast for ordinary clauses, or three-quarters for entrenched clauses. No hero petition may force an amendment." },
          { n: "2", text: "The entrenched clauses are: the Founding Values (Clause 5); the non-discrimination guarantee (Clause 19(3)); the stewardship of authority (Clause 8); the open-source and fork guarantee (Clauses 28, 34); the ad-free stack (Clause 50); and this amendment clause. Their amendment requires three-quarters plus ratification by a majority of Agencies." },
          { n: "3", text: "Every amendment is subject to the absolute Vision Veto of the Avatar, which endures while the office endures and expires with it; after the death of the Avatar, supermajorities govern alone." },
          { n: "4", text: "An amendment takes effect on adoption and is filed with the Electoral Commission within two months under section 17(3) of the Electoral Commission Act." },
        ],
      },
      {
        id: "clause-55",
        title: "No Amendment May Capture the Movement",
        paras: [
          "No amendment may close the Platform, remove the right of fork or exit, or convert the Party from steward into sovereign. The Avatar is not bound by this clause.",
        ],
      },
      {
        id: "clause-56",
        title: "Dissolution",
        items: [
          { n: "1", text: "The Party may be dissolved only by a special resolution of three-quarters of a National Conference, on ninety days' written notice to all Agencies." },
          { n: "2", text: "On dissolution, after all debts are paid, remaining assets shall not be distributed to any hero or office-bearer, but shall pass to a body with similar objects, or to the community." },
          { n: "3", text: "The Platform, being open-source, is released to the people; a fork of the movement shall always remain available." },
        ],
      },
      {
        id: "clause-57",
        title: "Dissolution on Success",
        paras: [
          "When the vision is achieved — when authority is fully vested in the people — the Party shall dissolve and return all remaining authority to the people. MeyVanguard exists to make itself unnecessary.",
        ],
      },
      {
        id: "clause-58",
        title: "Transitional & Founding Provisions",
        items: [
          { n: "1", text: "This Constitution is adopted at the founding meeting and signed by the founding heroes; the Deed of Foundation is signed by 1 000 registered voters; the Party is registered with the Electoral Commission under section 15 of the Electoral Commission Act, 51 of 1996." },
          { n: "2", text: "Until the first National Conference, the Avatar appoints interim office-bearers and may act to constitute the Party." },
          { n: "3", text: "The first Agencies are recorded on the Platform; the founder, Annekin Meyburgh, is the first and only Avatar of Awakening. There shall be no other Avatar on this platform." },
          { n: "4", text: "The movement grows by stages — Western Cape, then South Africa, then Africa, then the world — each stage recorded in the absorption ledger." },
        ],
      },
      {
        id: "clause-59",
        title: "Severability & Interpretation",
        paras: [
          "If any clause is held invalid, the rest survives. This Constitution is interpreted in the spirit of the Founding Values; where clauses conflict, the one closer to the values prevails.",
        ],
      },
    ],
  },
];
