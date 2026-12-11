/**
 * Board view types — client-safe shapes shared by the server data
 * fetchers (server-data.ts) and the client boards. No server imports
 * live here: importing server-data from a client component drags
 * next/headers into the browser bundle.
 */

export interface ServiceLine {
  id: string;
  name: string;
  status: string;
  whenLabel: string;
  backs: number;
  mine: boolean;
}

export interface ReportLine {
  id: string;
  serviceName: string;
  detail: string;
  status: string;
  whenLabel: string;
  canAdvance: boolean;
}

export interface AgencyData {
  ward: { name: string; place: string; heroes: number; acts: number; trend: string };
  services: ServiceLine[];
  reports: ReportLine[];
  signedIn: boolean;
}

export interface CouncilIssue {
  slug: string;
  title: string;
  body: string;
  topic: string;
  for: number;
  against: number;
  myChoice: "for" | "against" | null;
}

export interface CouncilHero {
  id: string;
  name: string;
  handle: string;
  town: string;
  rank: string;
}

export interface CouncilData {
  issues: CouncilIssue[];
  heroes: CouncilHero[];
  myDelegation: { mode: string; delegateHeroId: string | null; aiProxy: string | null; topic: string } | null;
  myHeroId: string | null;
  signedIn: boolean;
}

export interface SquadLine {
  id: string;
  name: string;
  lookingFor: string;
  leaderName: string;
  leaderHandle: string;
  leaderTown: string;
  leaderRank: string;
  signups: number;
  mine: boolean;
}

export interface AcademyModuleLine {
  id: string;
  n: string;
  title: string;
  minutes: number;
  body: string;
  unlock: string;
  state: "done" | "active" | "todo" | "locked";
  pct: number;
}

export interface AcademyData {
  modules: AcademyModuleLine[];
  signedIn: boolean;
}

/** Named AI delegates a hero can lend their voice to (Clause 31). */
export const AI_PROXIES = [
  { id: "steward", label: "Steward proxy — votes as you would" },
  { id: "ledger", label: "Ledger proxy — checks every cent" },
] as const;
