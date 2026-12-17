"use client";

import { useEffect, useState } from "react";
import { MeyCard } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";

export interface ActivityItem {
  id: string;
  kind: "attempt" | "enrolment";
  label: string;
  correct?: boolean;
  at: string;
}

/**
 * Live cohort activity — realtime postgres_changes on attempts and
 * enrolments, scoped by RLS (a mentor sees mentee rows arriving live;
 * a student sees their own stream). New rows prepend as they land.
 */
export default function CohortFeed({ initial }: { initial: ActivityItem[] }) {
  const [items, setItems] = useState<ActivityItem[]>(initial);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const client = getBrowserClient();
    const channel = client
      .channel("meysuperpower-cohort-activity")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "meysuperpower_attempts" },
        (payload) => {
          const row = payload.new as { id: string; correct: boolean; created_at: string };
          setLive(true);
          setItems((prev) =>
            [
              {
                id: row.id,
                kind: "attempt" as const,
                label: row.correct ? "Exercise answered correctly" : "Exercise attempted",
                correct: row.correct,
                at: row.created_at,
              },
              ...prev,
            ].slice(0, 30),
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "meysuperpower_enrolments" },
        (payload) => {
          const row = payload.new as { id: string; course_id: string; enrolled_at: string };
          setLive(true);
          setItems((prev) =>
            [
              {
                id: row.id,
                kind: "enrolment" as const,
                label: `Enrolled in ${row.course_id}`,
                at: row.enrolled_at,
              },
              ...prev,
            ].slice(0, 30),
          );
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLive(true);
      });
    return () => {
      void client.removeChannel(channel);
    };
  }, []);

  return (
    <MeyCard>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>
            Cohort activity
          </h2>
          <span
            className="font-mono text-xs"
            style={{ color: live ? "var(--mey-success, var(--mey-accent))" : "var(--mey-text-muted)" }}
          >
            {live ? "● live" : "○ connecting…"}
          </span>
        </div>
        {items.length === 0 ? (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No activity yet — enrolments and graded attempts land here as they happen.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {items.map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span>
                  {item.kind === "enrolment" ? "⚡" : item.correct ? "✓" : "·"} {item.label}
                </span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {new Date(item.at).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MeyCard>
  );
}
