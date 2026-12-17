import Link from "next/link";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import { loadCurriculum, loadLearnerStates, requireSeat } from "@/lib/server-data";
import type { SkillStateName } from "@/lib/learn";

const STATE_LABEL: Record<SkillStateName, string> = {
  mastered: "Mastered",
  learning: "Learning",
  available: "Available",
  locked: "Locked",
};

function stateStyle(state: SkillStateName): React.CSSProperties {
  switch (state) {
    case "mastered":
      return { background: "color-mix(in srgb, var(--mey-success) 22%, transparent)", color: "var(--mey-success)", borderColor: "var(--mey-success)" };
    case "learning":
      return { background: "color-mix(in srgb, var(--mey-accent) 18%, transparent)", color: "var(--mey-accent)", borderColor: "var(--mey-accent)" };
    case "available":
      return { background: "var(--mey-surface-muted)", color: "var(--mey-text)", borderColor: "var(--mey-line-strong)" };
    case "locked":
      return { background: "transparent", color: "var(--mey-text-muted)", borderColor: "var(--mey-line)" };
  }
}

export default async function MapPage() {
  const { client, user } = await requireSeat();
  const curriculum = await loadCurriculum(client);
  const { states } = await loadLearnerStates(client, user.id);
  const stateById = new Map(states.map((s) => [s.skill.id, s]));
  const titleById = new Map(curriculum.skills.map((s) => [s.id, s.title]));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="Learning map"
        title="Mathematics path"
        description={
          <p>
            Skills unlock only when their prerequisites are mastered (≥ 80%). Follow the chain:
            fractions first, then decimals, then percentages.
          </p>
        }
      />

      {curriculum.subjects.map((subject) => (
        <section key={subject.id} className="flex flex-col gap-4" aria-label={subject.title}>
          <div>
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.8rem", margin: 0 }}>{subject.title}</h2>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{subject.blurb}</p>
          </div>
          {curriculum.courses
            .filter((c) => c.subject_id === subject.id)
            .map((course) => (
              <div key={course.id} className="flex flex-col gap-4">
                <MeyCard>
                  <h3 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.4rem", margin: 0 }}>{course.title}</h3>
                  <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{course.blurb}</p>
                </MeyCard>
                {curriculum.units
                  .filter((u) => u.course_id === course.id)
                  .sort((a, b) => a.sort - b.sort)
                  .map((unit) => (
                    <section key={unit.id} aria-label={unit.title} className="flex flex-col gap-2">
                      <h3 className="font-mono text-sm tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)", margin: 0 }}>
                        {unit.title}
                      </h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        {curriculum.lessons
                          .filter((l) => l.unit_id === unit.id)
                          .sort((a, b) => a.sort - b.sort)
                          .map((lesson) => {
                            const st = stateById.get(lesson.skill_id);
                            const pct = st ? Math.round(st.score * 100) : 0;
                            return (
                              <MeyCard key={lesson.id}>
                                <div className="flex flex-col gap-2">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <h4 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.2rem", margin: 0 }}>
                                      {lesson.title}
                                    </h4>
                                    {st && (
                                      <span
                                        className="rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold"
                                        style={stateStyle(st.state)}
                                      >
                                        {STATE_LABEL[st.state]} · {pct}%
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{lesson.summary}</p>
                                  <div
                                    className="h-2 overflow-hidden rounded-full"
                                    style={{ background: "var(--mey-surface-muted)" }}
                                    role="progressbar"
                                    aria-valuenow={pct}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-label={`${lesson.title} mastery`}
                                  >
                                    <div
                                      className="h-full"
                                      style={{
                                        width: `${pct}%`,
                                        background: st?.state === "mastered" ? "var(--mey-success)" : "var(--mey-accent)",
                                      }}
                                    />
                                  </div>
                                  {st && st.missingPrereqs.length > 0 && (
                                    <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                                      locked until: {st.missingPrereqs.map((id) => titleById.get(id) ?? id).join(", ")} mastered
                                    </p>
                                  )}
                                  {st && st.state !== "locked" ? (
                                    <div className="flex gap-2">
                                      <Link href={`/lessons/${lesson.id}`} className="text-sm font-semibold underline" style={{ color: "var(--mey-accent)" }}>
                                        Open lesson
                                      </Link>
                                      <Link href={`/lessons/${lesson.id}/practice`} className="text-sm font-semibold underline" style={{ color: "var(--mey-text)" }}>
                                        Exercises
                                      </Link>
                                    </div>
                                  ) : (
                                    <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                                      master the prerequisite skill to unlock
                                    </span>
                                  )}
                                </div>
                              </MeyCard>
                            );
                          })}
                      </div>
                    </section>
                  ))}
              </div>
            ))}
        </section>
      ))}
      <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
        <MeyTag>mastery ≥ 80% = unlocked</MeyTag> states are computed server-side from attempt history.
      </p>
    </div>
  );
}
