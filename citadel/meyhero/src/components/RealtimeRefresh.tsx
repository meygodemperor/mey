"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";

/**
 * Streams page data live: subscribes to meyhero tables and refreshes the
 * server components when deeds land or attestations move (second-tab
 * attest counts update without a manual reload).
 */
export default function RealtimeRefresh({ tables }: { tables: string[] }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tablesKey = tables.join(",");

  useEffect(() => {
    const client = getBrowserClient();
    const offs = tablesKey.split(",").map((table) =>
      subscribeTableChanges(client, {
        table,
        channelName: `meyhero-refresh-${table}`,
        onEvent: () => {
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => router.refresh(), 300);
        },
      }),
    );
    return () => {
      offs.forEach((off) => off());
      if (timer.current) clearTimeout(timer.current);
    };
  }, [tablesKey, router]);

  return null;
}
