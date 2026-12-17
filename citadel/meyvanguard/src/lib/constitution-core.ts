/**
 * The constitution core the app runs on — the founder-ratified subset of
 * the founding text (`constitution-data.ts` keeps the whole document).
 * Rendered on /constitution under the status banner. Clause TEXT only
 * changes with explicit founder approval; this file paraphrases nothing
 * silently — `text` lines quote or faithfully condense the clauses named.
 */

export interface CoreClause {
  clause: number;
  label: string;
  text: string;
}

export const CONSTITUTION_STATUS_BANNER =
  "Founding text. The core below is what the platform runs on; the rest is under renegotiation — clause by clause, in the open.";

export const CONSTITUTION_CORE: CoreClause[] = [
  { clause: 4, label: "The vision", text: "Complete decentralized authority by the people, reached by lawful and democratic means — beginning in South Africa." },
  { clause: 5, label: "Founding values (entrenched)", text: "Awakening before dogma · power to the lowest · authority as trust · many agencies, one awakening · the open ledger · the leader who makes themselves unnecessary · advance by law, vote and service · no race, no sex, no creed divides the awakened · to found, to join, to leave." },
  { clause: 8, label: "Stewardship & redundancy", text: "The Party owns no public authority. Authority absorbed is held in trust for the community, and every office-holder works to make their own office unnecessary." },
  { clause: 12, label: "Any hero may found an Agency", text: "No minimum number of heroes, no permission from any higher structure — by adopting this Constitution and an Agency charter." },
  { clause: 18, label: "Autonomy, fork, exit", text: "Agencies are replicable and independent; an Agency may fork, exit or disaffiliate. No higher structure dissolves one without defined grounds and due process." },
  { clause: 20, label: "Joining", text: "Register on the Platform and accept this Constitution. No oath or ritual is required." },
  { clause: 22, label: "Rights of heroes", text: "Equal vote in the Party Realm; weighted vote (1–100, transparent) in the Community Realm; to delegate and be delegated to; to found an Agency; to stand as a Vanguard; to speak and dissent freely; to due process; to recall any delegate." },
  { clause: 28, label: "The Platform", text: "The decision engine is decentralized, open-source, auditable and forkable." },
  { clause: 34, label: "Fork", text: "The people may fork the system at any time; a fork requires no Party consent. The Platform may not be used to entrench the Party or capture a community." },
  { clause: 49, label: "Open money", text: "Beyond the legal minimum, all income and expenditure are published in the open ledger, by source, amount and purpose." },
  { clause: 50, label: "Ad-free stack (entrenched)", text: "No advertising of any kind anywhere in the MeyVanguard technology stack. Hero data is never sold, rented or used for advertising." },
  { clause: 51, label: "Community Treasury separation", text: "Community funds are directed by community vote and logged openly. The founder's symbolic seat has no authority over the Community Treasury." },
  { clause: 56, label: "Dissolution", text: "On dissolution, remaining assets pass to a body with similar objects or to the community — never to heroes or office-bearers." },
  { clause: 57, label: "Dissolution on success", text: "When authority is fully vested in the people, the Party dissolves. MeyVanguard exists to make itself unnecessary." },
];

/** Clauses kept published as founding text while carrying no in-app powers. */
export const CONSTITUTION_SYMBOLIC = [
  { clauses: "9–11", label: "The Avatar of Awakening" },
  { clauses: "37.4 · 41.3 · 45.3", label: "Vision vetoes" },
  { clauses: "54–55", label: "Solo amendment powers" },
] as const;
