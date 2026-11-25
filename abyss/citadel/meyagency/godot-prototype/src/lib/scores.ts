"use client";

import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";

export const SCORES_TABLE = "meyagency_godotprototype_scores";

export interface ScoreRow {
  user_id: string;
  score: number;
  wave: number;
  total: number;
  player_name: string;
  created_at: string;
}

/** Persist a finished run for the signed-in user. Null when signed out. */
export async function saveScore(input: {
  score: number;
  wave: number;
  total: number;
  playerName: string;
}): Promise<{ saved: boolean; reason?: string }> {
  const client = getBrowserClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return { saved: false, reason: "Not signed in — run kept locally only." };
  const { error } = await client.from(SCORES_TABLE).insert({
    user_id: data.user.id,
    score: input.score,
    wave: input.wave,
    total: input.total,
    player_name: input.playerName,
  });
  if (error) return { saved: false, reason: error.message };
  return { saved: true };
}

/** Latest runs across all players (owner-RLS reads apply per row). */
export async function fetchRecentScores(limit = 11): Promise<ScoreRow[]> {
  const client = getBrowserClient();
  const { data, error } = await client
    .from(SCORES_TABLE)
    .select("user_id, score, wave, total, player_name, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as ScoreRow[];
}

/** Live leaderboard feed — every insert lands here across all players. */
export function subscribeScores(onInsert: (row: ScoreRow) => void): () => void {
  return subscribeTableChanges(getBrowserClient(), {
    table: SCORES_TABLE,
    onEvent: (change) => {
      if (change.event !== "INSERT") return;
      onInsert(change.record as unknown as ScoreRow);
    },
  });
}
