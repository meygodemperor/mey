/**
 * @meymatrix/works types — the opportunities system (PLAN §5.3):
 * "someone needs help / someone offers a task, people answer it".
 * Pure data contracts; the status flow lives in transitions.ts.
 */

/** What kind of opportunity this is. */
export type OpportunityKind = "help-request" | "task" | "concern";

/** Lifecycle state of an opportunity (see STATUS_FLOW). */
export type OpportunityStatus = "open" | "claimed" | "in_progress" | "done" | "closed";

/** How soon the opportunity needs answering. */
export type Urgency = "normal" | "soon" | "now";

/** One concrete chance to help, posted by anyone, answered by anyone. */
export interface Opportunity {
  id: string;
  title: string;
  detail: string;
  kind: OpportunityKind;
  status: OpportunityStatus;
  urgency: Urgency;
  neededByISO?: string;
  requesterId: string;
  /** Owning Agency scope, when the opportunity belongs to a local crew. */
  agencyId?: string;
  /** Council matter this opportunity spawned from, when escalated. */
  sourceIssueId?: string;
  createdAtISO: string;
}

/** One hero's answer to one opportunity. */
export interface Responder {
  opportunityId: string;
  heroId: string;
  role: "responder" | "owner";
  joinedAtISO: string;
}
