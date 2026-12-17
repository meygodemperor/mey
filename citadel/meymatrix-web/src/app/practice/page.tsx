import { MeyCard } from "@meymatrix/ui";
import Link from "next/link";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { PracticeTabs } from "@/components/SeatTabs";
import { Eyebrow, EmptyNote } from "@/components/BoardBits";
import { scenarioStats, scenarioTitle } from "@/lib/matrix";
import { formatDateShort } from "@/lib/format";

export const metadata = { title: "Practice — MeyMatrix" };

export default async function PracticePage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const stats = scenarioStats(board.sessions);
  const recent = [...board.sessions].slice(-6).reverse();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <PracticeTabs />
      <section>
        <Eyebrow>Abyss seat · practice</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Failure costs nothing</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          The practice log: every attempt tracked, best and trend derived, nothing punished.
          Pick a shelf above — log a run by hand, or read the trends your runs are already telling.
        </p>
      </section>

      <MeyCard className="p-6">
        <h2 className="font-heading text-xl font-bold uppercase">Latest runs</h2>
        {recent.length ? (
          <div className="mt-3 grid gap-2">
            {recent.map((s) => (
              <div key={s.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">{scenarioTitle(board.catalogue, s.scenario_slug)}</span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {s.score !== null ? `${Math.round(s.score)}` : "unscored"} · ×{s.attempts} attempts ·{" "}
                  {s.heart_rate_avg ? `${s.heart_rate_avg} bpm · ` : ""}
                  {formatDateShort(s.played_at)} · {s.source}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2">
            <EmptyNote>
              Nothing logged yet.{" "}
              <Link href="/practice/log" className="underline underline-offset-4">
                Log the first run →
              </Link>
            </EmptyNote>
          </div>
        )}
        <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          {stats.length} scenario{stats.length === 1 ? "" : "s"} with history ·{" "}
          {board.sessions.reduce((a, s) => a + s.attempts, 0)} attempts on record.
        </p>
      </MeyCard>
    </div>
  );
}
