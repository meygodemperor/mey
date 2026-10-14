import type { MeySupabaseClient } from "@meygod/auth/client";
import {
  getFallbackState,
  type MeyStreamState,
  type StreamPresence,
} from "./stream-state";

/** Row shape of public.meystream_state (mirrors the migration). */
export interface StreamStateRow {
  id: number;
  topic: string;
  project: string;
  labor: number;
  day: number;
  session: number | null;
  series: string;
  category: string;
  twitch_channel: string;
  live: boolean;
  source: "laptop" | "fallback" | "none";
  heartbeat_at: string | null;
  updated_at: string;
}

/** A heartbeat older than this means the publisher is gone, whatever `live` says. */
export const PRESENCE_FRESH_MS = 66_000;
const REFRESH_TICK_MS = 11_000;

export function rowToState(row: StreamStateRow): MeyStreamState {
  const presence: StreamPresence = {
    live: row.live,
    source: row.source,
    updatedAt: row.heartbeat_at ?? row.updated_at,
  };
  return {
    details: {
      topic: row.topic,
      project: row.project,
      labor: row.labor,
      day: row.day,
      session: row.session,
      series: row.series,
      category: row.category,
    },
    presence,
  };
}

/** Live = manager says live AND the heartbeat is fresh. */
export function isFreshLive(state: MeyStreamState, now: Date = new Date()): boolean {
  if (!state.presence.live) return false;
  const age = now.getTime() - new Date(state.presence.updatedAt).getTime();
  return age >= 0 && age <= PRESENCE_FRESH_MS;
}

export function refreshTickMs(): number {
  return REFRESH_TICK_MS;
}

export async function fetchStreamState(client: MeySupabaseClient): Promise<MeyStreamState> {
  const { data, error } = await client.from("meystream_state").select("*").eq("id", 1).maybeSingle();
  if (error || !data) return getFallbackState();
  return rowToState(data as unknown as StreamStateRow);
}

/** Subscribe to singleton-row updates; returns an unsubscribe function. */
export function subscribeStreamState(
  client: MeySupabaseClient,
  onState: (state: MeyStreamState) => void,
): () => void {
  const channel = client
    .channel("meystream-state")
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "meystream_state", filter: "id=eq.1" },
      (payload) => {
        onState(rowToState(payload.new as unknown as StreamStateRow));
      },
    )
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}
