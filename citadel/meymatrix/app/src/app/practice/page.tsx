import Link from "next/link";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { PracticeTabs } from "@/components/SeatTabs";
import { Eyebrow } from "@/components/BoardBits";

export const metadata = { title: "Practice — MeyMatrix" };

/** Selector page: mandala owns the screen; shelves carry the content. */
export default async function PracticePage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const attempts = board.sessions.reduce((a, s) => a + s.attempts, 0);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <PracticeTabs />
      <section>
        <Eyebrow>Abyss seat · practice</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Failure costs nothing</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          The practice log: every attempt tracked, best and trend derived, nothing punished.
          Pick an eye above — <strong>Log</strong> (abyss) to record a run by hand,{" "}
          <strong>Trends</strong> (tree) to read what the runs are already telling.
        </p>
        <p className="mt-3 flex flex-wrap gap-4 text-sm">
          <Link href="/practice/log" className="underline underline-offset-4">
            Log a run →
          </Link>
          <Link href="/practice/trends" className="underline underline-offset-4">
            Best &amp; trends →
          </Link>
        </p>
        <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {board.sessions.length} session rows · {attempts} attempts on record
        </p>
      </section>
    </div>
  );
}
