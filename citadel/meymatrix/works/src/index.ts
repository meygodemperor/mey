/**
 * @meymatrix/works — the MeyMatrix opportunities system.
 * Opportunity types plus the status-flow rules. Pure TypeScript.
 */
export type {
  Opportunity,
  OpportunityKind,
  OpportunityStatus,
  Responder,
  Urgency,
} from "./types.ts";
export { canTransition, isActionable, nextStatuses, STATUS_FLOW } from "./transitions.ts";
