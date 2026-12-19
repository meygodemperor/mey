import Link from "next/link";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { SkillsTabs } from "@/components/SeatTabs";
import { Eyebrow } from "@/components/BoardBits";

export const metadata = { title: "Skills — MeyMatrix" };

/** Selector page: mandala owns the screen; shelves carry the content. */
export default async function SkillsPage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <SkillsTabs />
      <section>
        <Eyebrow>Lightning seat · skills</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Skill progression</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Levels derived from your imported and logged runs, beside the manual assessments.
          Pick an eye above — <strong>Progression</strong> (lightning) to read the board,{" "}
          <strong>Assessments</strong> (cross) to record a human judgement.
        </p>
        <p className="mt-3 flex flex-wrap gap-4 text-sm">
          <Link href="/skills/progression" className="underline underline-offset-4">
            Progression →
          </Link>
          <Link href="/skills/assessments" className="underline underline-offset-4">
            Assessments →
          </Link>
        </p>
        <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {board.sessions.length} session rows on record · {board.assessments.length} assessments
        </p>
      </section>
    </div>
  );
}
