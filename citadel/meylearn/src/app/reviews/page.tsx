import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { loadCurriculum, loadLearnerStates, requireSeat, skillTitle } from "@/lib/server-data";
import { formatDateTime } from "@/lib/learn";

export default async function ReviewsPage() {
  const { client, user } = await requireSeat();
  const curriculum = await loadCurriculum(client);
  const s = await loadLearnerStates(client, user.id);
  const stateById = new Map(s.states.map((x) => [x.skill.id, x]));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="Spaced repetition"
        title={`Reviews due · ${s.dueReviews.length}`}
        description={
          <p>
            SM-2 queue computed in SQL: correct answers space a skill out (ease factor grows the interval),
            wrong ones bring it back tomorrow. Practise a due skill to reschedule it.
          </p>
        }
      />
      {s.dueReviews.length === 0 ? (
        <MeyCard>
          <p className="m-0" style={{ color: "var(--mey-text-muted)" }}>
            Nothing due right now. New attempts will schedule their own reviews.
          </p>
        </MeyCard>
      ) : (
        <div className="flex flex-col gap-3">
          {s.dueReviews.map((r) => {
            const st = stateById.get(r.skill_id);
            return (
              <MeyCard key={r.skill_id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>
                      {skillTitle(curriculum, r.skill_id)}
                    </h2>
                    <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      due {formatDateTime(r.due_at)} · ease {Number(r.ease).toFixed(2)} · interval{" "}
                      {r.interval_days}d · repetitions {r.repetitions}
                      {st ? ` · mastery ${Math.round(st.score * 100)}%` : ""}
                    </p>
                  </div>
                  <Link href={`/practice?skill=${r.skill_id}`}>
                    <MeyButton>Review now</MeyButton>
                  </Link>
                </div>
              </MeyCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
