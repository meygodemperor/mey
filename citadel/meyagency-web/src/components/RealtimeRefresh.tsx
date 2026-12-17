"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";

/**
 * Streams page data live: subscribes to meyagency tables and refreshes
 * the server components when quests/stakes/acceptances move (a settled
 * market or a fresh attestation updates every open board instantly).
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
        channelName: `meyagency-refresh-${table}`,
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
