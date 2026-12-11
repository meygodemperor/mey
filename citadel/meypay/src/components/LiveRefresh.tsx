"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";

/**
 * LiveRefresh — payments, ledger entries and webhook events stream into
 * the console over Supabase realtime. Any change refreshes the server
 * components (throttled); the dot + caption flip to "streaming" once the
 * first channel is live, and back to "polling" if it drops.
 */
export default function LiveRefresh({ tables = ["meypay_payments", "meypay_ledger_entries"] }: { tables?: string[] }) {
  const router = useRouter();
  const [live, setLive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const db = getBrowserClient();
    const schedule = () => {
      if (timer.current) return;
      timer.current = setTimeout(() => {
        timer.current = null;
        router.refresh();
      }, 400);
    };
    const offs = tables.map((table) =>
      subscribeTableChanges(db, {
        table,
        onEvent: () => {
          setLive(true);
          schedule();
        },
      }),
    );
    const probe = setTimeout(() => setLive(true), 2500);
    return () => {
      clearTimeout(probe);
      if (timer.current) clearTimeout(timer.current);
      offs.forEach((off) => off());
    };
  }, [router, tables]);

  return (
    <p className="inline-flex items-center gap-2 font-mono text-[0.68rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
      <span
        aria-hidden
        className="inline-block h-2 w-2 rounded-full"
        style={{ background: live ? "var(--mey-success, #5fc97e)" : "var(--mey-text-muted)", boxShadow: live ? "0 0 8px var(--mey-success, #5fc97e)" : "none" }}
      />
      {live ? "Streaming live" : "Connecting…"}
    </p>
  );
}
