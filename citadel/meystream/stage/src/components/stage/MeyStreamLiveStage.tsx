"use client";

import { useEffect, useState } from "react";
import { getMeyBrowserClient } from "@meygod/auth/client";
import { MeyStreamStage } from "./MeyStreamStage";
import {
  fetchStreamState,
  isFreshLive,
  refreshTickMs,
  subscribeStreamState,
} from "@/lib/stream-live";
import { getFallbackState, type MeyStreamState } from "@/lib/stream-state";

/**
 * MeyStreamLiveStage — binds MeyStreamStage to Supabase Realtime. Starts from
 * the fallback canon state (offline-first: the kiosk never shows a blank
 * screen), upgrades to the live row when it arrives, and treats a stale
 * heartbeat as offline even if the row still claims live.
 */
export function MeyStreamLiveStage() {
  const [state, setState] = useState<MeyStreamState>(() => getFallbackState());
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const client = getMeyBrowserClient();
    let cancelled = false;
    void fetchStreamState(client).then((s) => {
      if (!cancelled) setState(s);
    });
    const unsubscribe = subscribeStreamState(client, (s) => {
      if (!cancelled) setState(s);
    });
    const tick = setInterval(() => setNow(new Date()), refreshTickMs());
    return () => {
      cancelled = true;
      unsubscribe();
      clearInterval(tick);
    };
  }, []);

  const live = isFreshLive(state, now);
  return <MeyStreamStage state={{ ...state, presence: { ...state.presence, live } }} />;
}
