import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { SkillsTabs } from "@/components/SeatTabs";
import { Eyebrow } from "@/components/BoardBits";
import { SkillProgression } from "@/components/SkillViews";

export const metadata = { title: "Skills — MeyMatrix" };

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
          Pick a shelf above — progression to read the board, assessments to record one.
        </p>
      </section>
      <SkillProgression catalogue={board.catalogue} sessions={board.sessions} assessments={board.assessments} />
    </div>
  );
}
