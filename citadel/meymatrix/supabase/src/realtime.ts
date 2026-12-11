import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

/**
 * Generic postgres_changes subscription — the kit's only realtime pipe.
 * App-specific logic (which table, which filter, what to do with rows)
 * lives in the app, never here. Reconnect handling is realtime-js built-in;
 * the returned function removes the channel.
 */
export interface TableChange {
  event: "INSERT" | "UPDATE" | "DELETE";
  schema: string;
  table: string;
  record: Record<string, unknown>;
}

export function subscribeTableChanges(
  client: SupabaseClient,
  opts: {
    table: string;
    schema?: string;
    filter?: string;
    /** Unique channel topic when several subscribers share one table
     * (e.g. one reaction bar per deed). Defaults to `mey-<table>` —
     * reusing a subscribed topic makes realtime-js throw on `.on()`. */
    channelName?: string;
    onEvent: (change: TableChange) => void;
  },
): () => void {
  const channel: RealtimeChannel = client.channel(opts.channelName ?? `mey-${opts.table}`);
  channel.on(
    "postgres_changes",
    {
      event: "*",
      schema: opts.schema ?? "public",
      table: opts.table,
      ...(opts.filter ? { filter: opts.filter } : {}),
    },
    (payload) => {
      const event = String((payload as { eventType?: string }).eventType ?? "").toUpperCase();
      if (event !== "INSERT" && event !== "UPDATE" && event !== "DELETE") return;
      const data = (payload as { new?: unknown; old?: unknown }).new ?? {};
      opts.onEvent({
        event,
        schema: opts.schema ?? "public",
        table: opts.table,
        record: (data ?? {}) as Record<string, unknown>,
      });
    },
  );
  void channel.subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}
