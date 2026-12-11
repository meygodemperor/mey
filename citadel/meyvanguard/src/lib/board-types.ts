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
  wardId?: string;
  wardSlug?: string;
}

export type ReportStatus = "reported" | "triaged" | "in-progress" | "resolved";

export interface ReportLine {
  id: string;
  serviceId: string | null;
  serviceName: string;
  wardSlug: string;
  wardName: string;
  detail: string;
  status: ReportStatus | string;
  whenLabel: string;
  reporterName: string;
  mine: boolean;
  canAdvance: boolean;
  canReopen: boolean;
  backs: number;
  myBack: boolean;
  photoUrl: string | null;
  lastActorName: string | null;
}

export interface WardLine {
  id: string;
  slug: string;
  name: string;
  region: string;
  heroes: number;
  acts: number;
  trend: string;
  openReports: number;
}

export interface EventLine {
  id: string;
  wardSlug: string;
  wardName: string;
  title: string;
  place: string;
  startsAt: string;
  hostName: string;
  rsvps: number;
  mine: boolean;
  isHost: boolean;
}

export interface AgencyData {
  ward: { name: string; place: string; heroes: number; acts: number; trend: string };
  wardSlug: string;
  services: ServiceLine[];
  allServices: ServiceLine[];
  reports: ReportLine[];
  signedIn: boolean;
  wards: WardLine[];
  events: EventLine[];
  statusFilter: string;
}

export type IssueStatus = "proposed" | "open" | "closed";
export type VoteChoice = "for" | "against" | "abstain";

export interface CouncilIssue {
  id: string;
  slug: string;
  title: string;
  body: string;
  topic: string;
  status: IssueStatus;
  realm: "community" | "party";
  constitutional: boolean;
  quorumParticipants: number;
  quorumWeight: number;
  closesAt: string | null;
  proposerName: string;
  proposerId: string | null;
  /** Weighted tallies from meyvanguard_issue_tally (SQL). */
  forWeight: number;
  againstWeight: number;
  abstainWeight: number;
  participants: number;
  turnoutWeight: number;
  delegatedWeight: number;
  directCount: number;
  quorumMet: boolean;
  /** Legacy unweighted fields kept for the landing demo (mirrors). */
  for: number;
  against: number;
  myChoice: VoteChoice | null;
  myWeight: number | null;
}

export interface CouncilHero {
  id: string;
  name: string;
  handle: string;
  town: string;
  rank: string;
}

export interface DelegationLine {
  id: string;
  mode: string;
  delegateHeroId: string | null;
  delegateName: string | null;
  aiProxy: string | null;
  topic: string;
}

export interface DecisionLine {
  issueSlug: string;
  issueTitle: string;
  outcome: string;
  forWeight: number;
  againstWeight: number;
  abstainWeight: number;
  participants: number;
  turnoutWeight: number;
  quorumMet: boolean;
  vetoedByName: string | null;
  reason: string;
  decidedAt: string;
}

export interface PostLine {
  id: string;
  heroId: string;
  heroName: string;
  body: string;
  createdAt: string;
}

export interface ProxyLine {
  slug: string;
  label: string;
  description: string;
  positions: Record<string, VoteChoice>;
}

export interface CouncilData {
  issues: CouncilIssue[];
  heroes: CouncilHero[];
  myDelegation: DelegationLine | null;
  myDelegations: DelegationLine[];
  myHeroId: string | null;
  signedIn: boolean;
  isCustodian: boolean;
  decisions: DecisionLine[];
  postsByIssue: Record<string, PostLine[]>;
  proxies: ProxyLine[];
  topics: string[];
}

export interface SquadLine {
  id: string;
  name: string;
  purpose: string;
  lookingFor: string;
  wardId: string | null;
  wardName: string;
  wardSlug: string;
  corps: string;
  targetSize: number;
  members: number;
  openSlots: number;
  leaderId: string | null;
  leaderName: string;
  leaderHandle: string;
  leaderTown: string;
  leaderRank: string;
  signups: number;
  mine: boolean;
  isCaptain: boolean;
  archived: boolean;
}

export interface PoolHero {
  id: string;
  slug: string;
  name: string;
  handle: string;
  town: string;
  rank: string;
  lookingFor: string;
  wardName: string;
  corps: string;
}

export interface CallData {
  squads: SquadLine[];
  signedIn: boolean;
  wards: WardLine[];
  pool: PoolHero[];
  corpsList: string[];
  filter: { ward: string; corps: string; q: string };
}

export interface SquadDetailData {
  squad: SquadLine;
  members: { heroId: string; name: string; handle: string; rank: string; isCaptain: boolean }[];
  posts: PostLine[];
  isMember: boolean;
  signedIn: boolean;
  myHeroId: string | null;
}

export interface AcademyStep {
  sortOrder: number;
  title: string;
  body: string;
  viewed: boolean;
}

export interface QuizQuestionLine {
  id: string;
  sortOrder: number;
  prompt: string;
  choices: string[];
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
  steps: AcademyStep[];
  viewedCount: number;
  totalSteps: number;
  questions: QuizQuestionLine[];
  quizBest: number;
  quizAttempts: number;
  nextReviewAt: string | null;
  reviewDue: boolean;
  reviewStage: number;
}

export interface CertificateLine {
  code: string;
  track: string;
  fileUrl: string | null;
  issuedAt: string;
}

export interface AcademyData {
  modules: AcademyModuleLine[];
  signedIn: boolean;
  certificates: CertificateLine[];
  reviewsDue: { n: string; title: string; moduleId: string }[];
  subjectName: string | null;
  isMentor: boolean;
  mentorPanel: { heroName: string; moduleTitle: string; kind: string; whenLabel: string }[] | null;
  trackPct: number;
}

export interface AgencyNode {
  id: string;
  slug: string;
  label: string;
  x: number;
  y: number;
  kind: string;
  status: string;
}

export interface AgencyRow {
  id: string;
  slug: string;
  name: string;
  kind: string;
  status: string;
  purpose: string;
  wardName: string | null;
  members: number;
  acts: number;
  founderName: string | null;
  alliances: string[];
}

export interface CampaignLine {
  id: string;
  title: string;
  purpose: string;
  scope: string;
  pooledActs: number;
  hostName: string | null;
}

export interface AllianceData {
  nodes: AgencyNode[];
  edges: [string, string][];
  agencies: AgencyRow[];
  alliances: { id: string; slug: string; name: string; purpose: string; members: number }[];
  campaigns: CampaignLine[];
  signedIn: boolean;
  myHeroId: string | null;
}

export interface ActLine {
  id: string;
  title: string;
  kind: string;
  detail: string;
  tags: string[];
  points: number;
  status: string;
  quorum: number;
  endorsements: number;
  mine: boolean;
  myEndorsement: boolean;
  heroId: string;
  heroName: string;
  wardName: string;
  heroSlug: string;
  createdLabel: string;
  campaignTitle: string | null;
}

export interface OfficeLine {
  office: string;
  agencyName: string;
  startedOn: string | null;
  endedOn: string | null;
  note: string;
}

export interface BadgeLine {
  slug: string;
  label: string;
  description: string;
  awardedAt: string | null;
  earned: boolean;
}

export interface HeroCardData {
  id: string;
  slug: string;
  name: string;
  displayName: string;
  handle: string;
  town: string;
  skill: string;
  lookingFor: string;
  wardName: string;
  wardSlug: string | null;
  corps: string;
  avatarUrl: string | null;
  points: number;
  verifiedActs: number;
  endorsementsReceived: number;
  rank: string;
  rankTitle: string;
  badges: BadgeLine[];
  offices: OfficeLine[];
  acts: ActLine[];
  isCustodian: boolean;
  isMentor: boolean;
  openToSquad: boolean;
  memberSince: string;
}

export interface HeroConsoleData {
  card: HeroCardData;
  userId: string;
  wards: WardLine[];
  pendingActs: ActLine[];
  signedIn: boolean;
}

export interface WardDetailData {
  ward: WardLine;
  members: { slug: string; name: string; handle: string; rank: string; corps: string }[];
  officers: { heroName: string; heroSlug: string; office: string; agencyName: string; note: string }[];
  services: ServiceLine[];
  reports: ReportLine[];
  events: EventLine[];
  signedIn: boolean;
}

export interface NotificationLine {
  id: string;
  kind: string;
  subject: string;
  link: string;
  read: boolean;
  whenLabel: string;
}

export interface SwordData {
  signedIn: boolean;
  heroId: string | null;
  heroName: string;
  rank: string;
  points: number;
  wardName: string;
  wardSlug: string | null;
  myVotes: { slug: string; title: string; choice: string; status: string }[];
  delegations: DelegationLine[];
  openIssuesClosingSoon: { slug: string; title: string; closesAt: string | null }[];
  squads: { id: string; name: string; role: string; lastActivity: string | null }[];
  academy: { continueN: string | null; continueTitle: string | null; dueReviews: number; certificates: number; trackPct: number };
  reports: { id: string; serviceName: string; status: string; mine: boolean; detail: string }[];
  counts: { openIssues: number; dueReviews: number; openReportsWard: number; pendingActs: number; unread: number };
  notifications: NotificationLine[];
  badges: BadgeLine[];
  memberSince: string;
}

/** Named AI delegates a hero can lend their voice to (Clause 31). */
export const AI_PROXIES = [
  { id: "steward", label: "Steward proxy — votes as you would" },
  { id: "ledger", label: "Ledger proxy — checks every cent" },
] as const;
