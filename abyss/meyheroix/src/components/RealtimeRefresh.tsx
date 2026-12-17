"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";

/**
 * Streams page data live: subscribes to the given tables and refreshes the
 * server components when anything lands (new deed, support, notification).
 */
export default function RealtimeRefresh({
  tables,
  filter,
}: {
  tables: string[];
  filter?: string;
}) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tablesKey = tables.join(",");

  useEffect(() => {
    const client = getBrowserClient();
    const offs = tablesKey.split(",").map((table) =>
      subscribeTableChanges(client, {
        table,
        channelName: `meyheroix-refresh-${table}`,
        ...(filter ? { filter } : {}),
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
  }, [tablesKey, filter, router]);

  return null;
}
