import { MeyStreamLiveStage } from "@/components/stage/MeyStreamLiveStage";

/**
 * MeyStream stage home. Binds to Supabase Realtime (presence + stream_state);
 * offline-first — the fallback canon state renders until the live row arrives.
 */
export default function StreamHome() {
  return <MeyStreamLiveStage />;
}
