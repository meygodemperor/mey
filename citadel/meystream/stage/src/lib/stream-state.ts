/**
 * MeyStream shared state shapes. The live feed for these arrives in the
 * Supabase milestone (presence + stream_state); until then every consumer
 * renders from getFallbackState().
 */

export interface StreamDetails {
  topic: string;
  project: string;
  labor: number;
  day: number;
  session: number | null;
  series: string;
  category: string;
}

export interface StreamPresence {
  /** True while the laptop (or fallback loop) is publishing. */
  live: boolean;
  /** Which feed is hot: laptop program, Pi fallback loop, or nothing yet. */
  source: "laptop" | "fallback" | "none";
  /** ISO timestamp of the last heartbeat the manager accepted. */
  updatedAt: string;
}

export interface MeyStreamState {
  details: StreamDetails;
  presence: StreamPresence;
}

export const CRUCIFY_SERIES = "12 Labors of GodEmperor";
export const DEFAULT_CATEGORY = "Software & Game Development";

/** Crucify title canon: {topic} | {project} | L{labor}D{day}[#{session}] | {series} */
export function formatStreamTitle(d: StreamDetails): string {
  const session = d.session == null ? "" : `#${d.session}`;
  return `${d.topic} | ${d.project} | L${d.labor}D${d.day}${session} | ${d.series}`;
}

/** Rendered while the live state source is unwired. */
export function getFallbackState(): MeyStreamState {
  return {
    details: {
      topic: "Awakening",
      project: "",
      labor: 1,
      day: 1,
      session: null,
      series: CRUCIFY_SERIES,
      category: DEFAULT_CATEGORY,
    },
    presence: { live: false, source: "none", updatedAt: new Date(0).toISOString() },
  };
}

/** Playback endpoints resolved from public env (never secrets). */
export function getPlaybackConfig() {
  return {
    lanWhep: process.env.NEXT_PUBLIC_MTX_LAN_URL ?? "",
    edgeWhep: process.env.NEXT_PUBLIC_MTX_EDGE_URL ?? "",
    edgeHls: process.env.NEXT_PUBLIC_MTX_EDGE_HLS_URL ?? "",
    twitchChannel: process.env.NEXT_PUBLIC_TWITCH_CHANNEL ?? "",
    twitchParents: (process.env.NEXT_PUBLIC_TWITCH_PARENTS ?? "localhost").split(","),
  };
}
