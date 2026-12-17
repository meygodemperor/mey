"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";

/**
 * Streams page data live: subscribes to the named meycitadel tables
 * and refreshes the server components when bookings, tasks or
 * completions move — the house board updates in every open window.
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
        channelName: `meycitadel-refresh-${table}`,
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
