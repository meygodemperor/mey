/**
 * @meymatrix/works status flow (PLAN §5.3):
 * open -> claimed -> in_progress -> done, with closed as the exit from any
 * live state and release (claimed -> open) when a claim is handed back.
 * done may be administratively closed; closed is terminal.
 */
import type { OpportunityStatus } from "./types.ts";

/** Legal next statuses per status. `closed` is terminal. */
export const STATUS_FLOW: Record<OpportunityStatus, readonly OpportunityStatus[]> = {
  open: ["claimed", "closed"],
  claimed: ["in_progress", "open", "closed"],
  in_progress: ["done", "closed"],
  done: ["closed"],
  closed: [],
};

/** Statuses still awaiting or receiving help. */
const ACTIONABLE: readonly OpportunityStatus[] = ["open", "claimed", "in_progress"];

/** True when `from -> to` is a legal step in the flow (same-status is not). */
export function canTransition(from: OpportunityStatus, to: OpportunityStatus): boolean {
  return STATUS_FLOW[from].includes(to);
}

/** Legal next statuses from `from`, as a fresh copy the caller may mutate. */
export function nextStatuses(from: OpportunityStatus): OpportunityStatus[] {
  return [...STATUS_FLOW[from]];
}

/** True for open / claimed / in_progress — help is still wanted or underway. */
export function isActionable(status: OpportunityStatus): boolean {
  return ACTIONABLE.includes(status);
}
