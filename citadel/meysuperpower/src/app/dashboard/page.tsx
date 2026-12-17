import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { requireSeat, loadCatalogue, loadLearnerState, lessonUnlockStates } from "@/lib/server-data";
import { rankTierFor, nextRankTier } from "@/lib/ranks";
import AcademyTabs from "@/components/seat/AcademyTabs";
import SyncStatus from "@/components/SyncStatus";

export const metadata: Metadata = {
  title: "My learning",
  description: "Your courses, progress, rank and due drills.",
  robots: { index: false, follow: true },
};

/** Dashboard — the learner's seat: rank, progress, drills, sync. */
export default async function DashboardPage() {
  const { client, user, profile } = await requireSeat();
  const [catalogue, state] = await Promise.all([
    loadCatalogue(client),
    loadLearnerState(client, user.id),
  ]);
  const summary = state.summary;
  const lessonsDone = summary?.lessons_done ?? 0;
  const coursesDone = summary?.courses_done ?? 0;
  const tier = rankTierFor(lessonsDone, coursesDone);
  const next = nextRankTier(lessonsDone, coursesDone);

  const enrolled = catalogue.courses.filter((c) => state.enrolledCourseIds.includes(c.id));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8 pb-8 sm:px-6 sm:pt-36">
      <AcademyTabs />

      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          {profile.role === "instructor" ? "Instructor seat" : "Student seat"} · Founding Cohort
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 1.05, margin: 0 }}>
          {profile.display_name.split(" ")[0]}’s charge
        </h1>
        <p style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          Rank <strong style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>{tier.label}</strong> · {summary?.xp ?? 0} XP ·{" "}
          {lessonsDone} lessons done · {coursesDone} courses complete
          {next ? (
            <>
              {" "}· next rank <strong>{next.label}</strong> at {next.minLessons} lessons
              {next.minCourses > 0 ? ` + ${next.minCourses} course` : ""}
            </>
          ) : (
            " · the top of the ladder"
          )}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <MeyCard>
          <div className="flex flex-col gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>Due drills</h2>
            {state.dueReviews.length > 0 ? (
              <>
                <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  {state.dueReviews.length} exercise{state.dueReviews.length === 1 ? "" : "s"} due for a
                  spaced revisit — keep them sharp.
                </p>
                <Link href="/practice">
                  <MeyButton>Start drills</MeyButton>
                </Link>
              </>
            ) : (
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Nothing due. Correct answers climb the ladder — 1, 3, 7, 16, 35 days.
              </p>
            )}
          </div>
        </MeyCard>

        <MeyCard>
          <div className="flex flex-col gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>Credential</h2>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {summary?.certificates ?? 0} minted. Finish every lesson in a course and your credential
              mints itself — verifiable in public by code.
            </p>
            <Link href="/certificates">
              <MeyButton variant="outline">Rank &amp; certificates</MeyButton>
            </Link>
          </div>
        </MeyCard>

        <MeyCard>
          <div className="flex flex-col gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>Offline sync</h2>
            <SyncStatus />
          </div>
        </MeyCard>
      </div>

      <section aria-label="My courses" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.6rem", margin: 0 }}>My courses</h2>
          <Link href="/courses" className="text-sm underline underline-offset-4" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
            Browse the catalogue
          </Link>
        </div>
        {enrolled.length === 0 ? (
          <MeyCard>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Not enrolled anywhere yet. Enrolment is free — pick a course and the first lesson opens
              immediately.{" "}
              <Link href="/courses" className="underline" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
                See the catalogue
              </Link>
            </p>
          </MeyCard>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {enrolled.map((course) => {
              const states = lessonUnlockStates(catalogue, course.id, state.progress);
              const lessons = catalogue.lessons.filter((l) => l.course_id === course.id);
              const done = lessons.filter((l) => states.get(l.id)?.complete).length;
              const nextLesson = lessons.find((l) => states.get(l.id)?.unlocked && !states.get(l.id)?.complete);
              return (
                <MeyCard key={course.id}>
                  <div className="flex flex-col gap-3">
                    <h3 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.3rem", margin: 0 }}>
                      {course.title}
                    </h3>
                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full border"
                      style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)" }}
                      role="progressbar"
                      aria-valuenow={done}
                      aria-valuemax={lessons.length}
                      aria-label={`${done} of ${lessons.length} lessons complete`}
                    >
                      <div
                        className="h-full"
                        style={{
                          width: `${lessons.length ? Math.round((done / lessons.length) * 100) : 0}%`,
                          background: "var(--mey-accent)",
                        }}
                      />
                    </div>
                    <p className="m-0 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      {done}/{lessons.length} lessons complete
                    </p>
                    {nextLesson ? (
                      <Link href={`/lessons/${nextLesson.id}`}>
                        <MeyButton>Continue: {nextLesson.title}</MeyButton>
                      </Link>
                    ) : (
                      <Link href={`/courses/${course.id}`}>
                        <MeyButton variant="outline">Course complete — view credential</MeyButton>
                      </Link>
                    )}
                  </div>
                </MeyCard>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
