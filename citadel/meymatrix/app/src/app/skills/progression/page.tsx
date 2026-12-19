import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { SkillsTabs } from "@/components/SeatTabs";
import { Eyebrow } from "@/components/BoardBits";
import { SkillProgression } from "@/components/SkillViews";

export const metadata = { title: "Skill progression — MeyMatrix" };

export default async function SkillProgressionPage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <SkillsTabs />
      <section>
        <Eyebrow>Lightning seat · progression shelf</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Derived from your runs</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          The formula, plainly: derived level = round(1 + (average score ⁄ 100) × 3.5 +
          (scored sessions capped at 8 ⁄ 8) × 1.5), clamped to 1–6. The shown level is the
          higher of that derivation and the latest manual assessment.
        </p>
      </section>
      <SkillProgression catalogue={board.catalogue} sessions={board.sessions} assessments={board.assessments} />
    </div>
  );
}
