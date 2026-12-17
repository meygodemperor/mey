/**
 * Board view types — client-safe shapes shared by this app's server
 * data fetchers and its client components. No server imports live
 * here: importing a server-data module from a client component drags
 * next/headers into the browser bundle (the mey-new-app convention).
 */

export interface ProfileLine {
  id: string;
  role: "researcher" | "reviewer";
  displayName: string;
}

export interface RunLine {
  id: string;
  runNote: string;
  result: string;
  outcome: "met" | "missed" | "inconclusive" | null;
  recordedBy: string;
  recordedByName: string;
  recordedAt: string;
}

export interface ExperimentLine {
  id: string;
  title: string;
  hypothesis: string;
  protocol: string;
  status: "draft" | "running" | "complete" | "archived";
  createdBy: string;
  createdByName: string;
  createdAt: string;
  runs: RunLine[];
}

export interface EvalQuestionLine {
  id: string;
  prompt: string;
  criterion: string;
  scaleMax: number;
  position: number;
}

export interface EvalScoreLine {
  id: string;
  questionId: string;
  score: number;
  round: number;
  note: string;
  scoredBy: string;
  scoredByName: string;
  scoredAt: string;
}

/** One round of a trend, derived from attributed scores — never stored. */
export interface RoundMean {
  round: number;
  n: number;
  mean: number;
}

export interface EvalSetLine {
  id: string;
  title: string;
  description: string;
  createdByName: string;
  createdAt: string;
  questions: EvalQuestionLine[];
  scores: EvalScoreLine[];
  trend: RoundMean[];
}

export interface JournalTurnLine {
  id: string;
  sessionTitle: string;
  speaker: "user" | "assistant";
  body: string;
  virtueTags: string[];
  charterRef: string;
  recordedByName: string;
  recordedAt: string;
}

export interface CharterRevisionLine {
  id: string;
  version: number;
  title: string;
  body: string;
  changeNote: string;
  authoredByName: string;
  createdAt: string;
}

export interface CharterDocLine {
  id: string;
  slug: string;
  title: string;
  /** Revisions ascending by version; the current one is the last. */
  revisions: CharterRevisionLine[];
}

export type LinkKind = "experiment" | "eval" | "charter" | "journal" | "finding";

export interface ResearchLinkLine {
  id: string;
  fromKind: LinkKind;
  fromId: string;
  fromTitle: string;
  toKind: LinkKind;
  toId: string;
  toTitle: string;
  note: string;
  createdByName: string;
  createdAt: string;
}

export interface FindingLine {
  id: string;
  title: string;
  summary: string;
  body: string;
  published: boolean;
  publishedAt: string | null;
  authorName: string;
  createdAt: string;
}

export interface LabSummary {
  experiments: number;
  runs: number;
  evalSets: number;
  scores: number;
  journalTurns: number;
  charterDocs: number;
  findingsPublished: number;
  latestTrend: RoundMean[];
  currentCharter: { title: string; version: number } | null;
}
