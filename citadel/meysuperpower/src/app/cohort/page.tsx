import type { Metadata } from "next";
import { MeyCard } from "@meymatrix/ui";
import { requireSeat } from "@/lib/server-data";
import { rankTierFor } from "@/lib/ranks";
import AcademyTabs from "@/components/seat/AcademyTabs";
import CohortFeed, { type ActivityItem } from "@/components/CohortFeed";

export const metadata: Metadata = {
  title: "Cohort",
  description: "Founding Cohort roster, progress and live activity.",
  robots: { index: false, follow: true },
};

export default async function CohortPage() {
  const { client, user, profile } = await requireSeat();

  const { data: membersData } = profile.cohort_id
    ? await client
        .from("meysuperpower_profiles")
        .select("id,display_name,role,mentor_id")
        .eq("cohort_id", profile.cohort_id)
        .order("role", { ascending: false })
    : { data: [] };
  const members = membersData ?? [];

  const ids = members.map((m) => m.id as string);
  const { data: summaryData } = ids.length
    ? await client
        .from("meysuperpower_user_summary")
        .select("user_id,lessons_done,courses_done,xp,enrolled_courses")
        .in("user_id", ids)
    : { data: [] };
  const summaryById = new Map(
    (summaryData ?? []).map((s) => [s.user_id as string, s]),
  );

  const [attemptsRes, enrolRes] = await Promise.all([
    client
      .from("meysuperpower_attempts")
      .select("id,exercise_id,correct,created_at")
      .order("created_at", { ascending: false })
      .limit(14),
    client
      .from("meysuperpower_enrolments")
      .select("id,course_id,enrolled_at")
      .order("enrolled_at", { ascending: false })
      .limit(6),
  ]);
  const activity: ActivityItem[] = [
    ...((attemptsRes.data ?? []).map((a) => ({
      id: a.id as string,
      kind: "attempt" as const,
      label: a.correct ? "Exercise answered correctly (server-graded)" : "Exercise attempted",
      correct: a.correct as boolean,
      at: a.created_at as string,
    })) ?? []),
    ...((enrolRes.data ?? []).map((e) => ({
      id: e.id as string,
      kind: "enrolment" as const,
      label: `Enrolled in ${e.course_id as string}`,
      at: e.enrolled_at as string,
    })) ?? []),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const isInstructor = profile.role === "instructor";

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8 pb-8 sm:px-6 sm:pt-36">
      <AcademyTabs />
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          {isInstructor ? "Mentor view" : "Your cohort"}
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 1.05, margin: 0 }}>
          Founding Cohort
        </h1>
        <p style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          {isInstructor
            ? "Every learner you mentor, with progress derived from server-graded attempts — live activity below as it lands."
            : "Your cohort-mates and your own progress. Activity streams live as the cohort trains."}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <MeyCard>
          <div className="flex flex-col gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.25rem", margin: 0 }}>Roster</h2>
            {members.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                No cohort assigned to your seat yet.
              </p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {members.map((m) => {
                  const s = summaryById.get(m.id as string);
                  const lessons = Number(s?.lessons_done ?? 0);
                  const courses = Number(s?.courses_done ?? 0);
                  const tier = rankTierFor(lessons, courses);
                  return (
                    <li
                      key={m.id as string}
                      className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-2 last:border-0"
                      style={{ borderColor: "var(--mey-line)" }}
                    >
                      <span className="font-semibold">
                        {m.display_name as string}
                        {m.id === user.id ? " (you)" : ""}
                      </span>
                      <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                        {m.role as string} · {tier.label} · {lessons} lessons · {Number(s?.xp ?? 0)} XP
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </MeyCard>
        <CohortFeed initial={activity} />
      </div>
    </main>
  );
}
