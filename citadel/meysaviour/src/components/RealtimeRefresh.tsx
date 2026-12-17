"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";

/**
 * Streams page data live: subscribes to the operations tables and
 * refreshes server components when incidents move, teams deploy or
 * ledger rows land — a second tab watching the board stays current.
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
        channelName: `meysaviour-refresh-${table}`,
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
