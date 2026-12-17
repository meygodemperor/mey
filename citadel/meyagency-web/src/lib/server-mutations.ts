import { svc } from "./session";

/**
 * MeyAgency money-path helpers for route handlers. Every points
 * movement is ONE Postgres transaction in SQL (migration …140007):
 * place-stake checks the derived balance and escrows atomically;
 * settle pays winners pro-rata from the whole pool (conserving it
 * exactly, dust to the largest stakes) and mints the quest reward
 * once. The settlement row + payout-once / mint-once indexes make a
 * second settle a harmless no-op (`already=true`, pays 0) — there is
 * deliberately no two-step fallback anywhere in the money path.
 */

export interface PlaceStakeResult {
  stakeId: string;
  balanceAfter: number;
}

export async function placeStake(args: {
  profileId: string;
  questId: string;
  side: "completed" | "failed";
  points: number;
  clientOpId: string;
}): Promise<PlaceStakeResult> {
  const { data, error } = await svc().rpc("meyagency_place_stake", {
    p_profile: args.profileId,
    p_quest: args.questId,
    p_side: args.side,
    p_points: args.points,
    p_op: args.clientOpId,
  });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as
    | { stake_id?: string; balance_after?: number }
    | null
    | undefined;
  if (!row?.stake_id) throw new Error("stake was not recorded");
  return { stakeId: row.stake_id, balanceAfter: row.balance_after ?? 0 };
}

export interface SettleResult {
  settled: boolean;
  already: boolean;
  payoutTotal: number;
  winners: number;
  outcome: string;
}

/**
 * Settle a quest's market exactly once. `completed` requires a
 * quorum-completed acceptance (RPC re-checks under the quest row
 * lock); `failed` requires the quest owner. Replaying returns
 * already=true and pays nothing — double-settle is impossible.
 */
export async function settleQuest(args: {
  questId: string;
  outcome: "completed" | "failed";
  byProfileId: string;
}): Promise<SettleResult> {
  const { data, error } = await svc().rpc("meyagency_settle_quest", {
    p_quest: args.questId,
    p_outcome: args.outcome,
    p_by: args.byProfileId,
  });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as
    | { settled?: boolean; already?: boolean; payout_total?: number; winners?: number; outcome?: string }
    | null
    | undefined;
  return {
    settled: row?.settled ?? false,
    already: row?.already ?? false,
    payoutTotal: row?.payout_total ?? 0,
    winners: row?.winners ?? 0,
    outcome: row?.outcome ?? args.outcome,
  };
}

/**
 * Quorum check after an attestation lands: if owner + participant
 * proof both stand, the acceptance completes (RPC) and the quest's
 * market settles completed (RPC) — mint + payouts in the same call
 * chain. Idempotent: replaying at quorum settles nothing twice.
 */
export async function completeAndSettleIfQuorum(
  acceptanceId: string,
  byProfileId: string,
): Promise<{ completed: boolean; settled: SettleResult | null }> {
  const { data, error } = await svc().rpc("meyagency_maybe_complete", {
    p_acceptance: acceptanceId,
  });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as
    | { completed?: boolean; quest_id?: string }
    | null
    | undefined;
  const completed = row?.completed ?? false;
  if (!completed || !row?.quest_id) return { completed, settled: null };
  const settled = await settleQuest({
    questId: row.quest_id,
    outcome: "completed",
    byProfileId,
  });
  return { completed, settled };
}
