"use client";

/**
 * Offline mirrors + realtime refresh for the seat pages. Server props
 * mirror into IndexedDB (readings + tasks the UI reads offline), and
 * Postgres changes on devices/readings/tasks/routines refresh the
 * server components so a household member sees firings land live.
 */
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import type { ReadingView, TaskView } from "@/lib/board-types";
import { mirrorRow } from "@/lib/offline";

const TABLES = [
  "meyparadise_devices",
  "meyparadise_readings",
  "meyparadise_tasks",
  "meyparadise_routines",
  "meyparadise_routine_runs",
];

export default function MirrorSync({ readings, tasks }: { readings: ReadingView[]; tasks: TaskView[] }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    for (const r of readings.slice(0, 60)) {
      void mirrorRow({ id: `reading-${r.id}`, kind: "reading", deviceId: r.deviceId, value: r.value, recordedAt: r.recordedAt });
    }
    for (const t of tasks) {
      void mirrorRow({ id: `task-${t.id}`, kind: "task", title: t.title, status: t.status });
    }
  }, [readings, tasks]);

  useEffect(() => {
    const client = getBrowserClient();
    const offs = TABLES.map((table) =>
      subscribeTableChanges(client, {
        table,
        channelName: `meyparadise-refresh-${table}`,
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
  }, [router]);

  return null;
}
