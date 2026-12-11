"use client";

import { useEffect, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import { kickMeyFlush, meyPendingOps } from "@meymatrix/pwa/sync";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { flushMeyLearn } from "@/lib/offline";

export default function SyncStatus() {
  const [pending, setPending] = useState<number | null>(null);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const ops = await meyPendingOps().catch(() => []);
    setPending(ops.filter((o) => o.store === "meylearn-attempts").length);
  }

  useEffect(() => {
    void refresh();
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const t = setInterval(() => void refresh(), 5000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      clearInterval(t);
    };
  }, []);

  return (
    <div className="flex flex-col items-start gap-2">
      <p className="m-0 font-mono text-sm">
        connection: <strong>{online ? "online" : "offline"}</strong> · attempts waiting to sync:{" "}
        <strong style={{ color: "var(--mey-accent)" }}>{pending ?? "…"}</strong>
      </p>
      <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Offline attempts queue in IndexedDB with a client id and sync exactly once — the server deduplicates
        on that id, so pressing sync twice never double-counts.
      </p>
      <MeyButton
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await flushMeyLearn(getBrowserClient()).catch(() => undefined);
          kickMeyFlush();
          await refresh();
          setBusy(false);
        }}
      >
        {busy ? "Syncing…" : "Sync now"}
      </MeyButton>
    </div>
  );
}
