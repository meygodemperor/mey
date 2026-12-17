import { MeyCard } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { SkillsTabs } from "@/components/SeatTabs";
import { Eyebrow, EmptyNote } from "@/components/BoardBits";
import AssessmentForm from "@/components/AssessmentForm";
import { formatDateShort } from "@/lib/format";

export const metadata = { title: "Assessments — MeyMatrix" };

export default async function AssessmentsPage() {
  const client = await createServerSupabaseClient();
  const { user, profile } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const traineeOptions =
    profile.role === "coach" && board.coachTrainees.length
      ? board.coachTrainees
      : [profile];
  const defaultTraineeId =
    profile.role === "coach" && board.coachTrainees[0] ? board.coachTrainees[0].id : profile.id;
  const skillTitle = (id: string) =>
    board.catalogue.skills.find((s) => s.id === id)?.title ?? id;
  const assessorName = (id: string | null) =>
    id === profile.id
      ? profile.display_name
      : (board.coachTrainees.find((t) => t.id === id)?.display_name ?? "coach");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <SkillsTabs />
      <section>
        <Eyebrow>Lightning seat · assessments shelf</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Human eyes, recorded</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          {profile.role === "coach"
            ? "Assess your trainees. The latest note stands beside the derived level until a newer one replaces it."
            : "Assess yourself honestly, or leave the judging to your coach. The latest assessment stands beside the derived level."}
        </p>
      </section>

      <MeyCard className="p-6">
        <AssessmentForm
          skills={board.catalogue.skills}
          traineeOptions={traineeOptions}
          defaultTraineeId={defaultTraineeId}
        />
      </MeyCard>

      <MeyCard className="p-6">
        <h2 className="font-heading text-xl font-bold uppercase">Assessment history</h2>
        {board.assessments.length ? (
          <div className="mt-3 grid gap-2">
            {[...board.assessments].reverse().slice(0, 20).map((a) => (
              <div key={a.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">{skillTitle(a.skill_id)} — level {a.level}/6</span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {assessorName(a.assessor_id)} · {formatDateShort(a.created_at)}
                </span>
                {a.note && (
                  <span className="w-full text-sm" style={{ color: "var(--mey-text-muted)" }}>
                    {a.note}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2">
            <EmptyNote>
              No manual assessments yet — derived levels carry the board until a human records one.
            </EmptyNote>
          </div>
        )}
      </MeyCard>
    </div>
  );
}
