import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { loadCurriculum, requireSeat } from "@/lib/server-data";
import { formatNumber } from "@/lib/format";

/** Mentor cohort view: members of the mentor's cohort with XP, mastery
 * progress and due-review counts (RLS: mentor_id = mentor, or same-cohort
 * mentor reads). Learners see a plain explanation instead. */
export default async function CohortPage() {
  const { client, user, profile } = await requireSeat();
  const curriculum = await loadCurriculum(client);

  if (profile.role !== "mentor") {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
        <MeyPageHeader
          eye="quill"
          kicker="Cohort"
          title="Mentors only"
          description={
            <p>
              This view shows a mentor their cohort&apos;s progress. Your own progress lives on your home
              page and the learning map.
            </p>
          }
        />
      </div>
    );
  }

  const { data: members } = await client
    .from("meylearn_profiles")
    .select("id,display_name,role,cohort_id")
    .eq("cohort_id", profile.cohort_id ?? "00000000-0000-0000-0000-000000000000")
    .order("display_name");
  const { data: cohort } = profile.cohort_id
    ? await client.from("meylearn_cohorts").select("name").eq("id", profile.cohort_id).maybeSingle()
    : { data: null };
  const { data: summaries } = await client.from("meylearn_user_summary").select("user_id,xp,level");
  const sumById = new Map((summaries ?? []).map((s) => [s.user_id as string, s]));
  const { data: masteryAll } = await client.from("meylearn_mastery").select("user_id,skill_id,score");
  const { data: reviewsAll } = await client.from("meylearn_reviews").select("user_id,due_at");
  const { data: certsAll } = await client.from("meylearn_certificates").select("user_id,course_id");

  const now = Date.now();
  const statsFor = (uid: string) => {
    const mine = (masteryAll ?? []).filter((m) => m.user_id === uid && Number(m.score) >= 0.8);
    const due = (reviewsAll ?? []).filter(
      (r) => r.user_id === uid && r.due_at && new Date(r.due_at as string).getTime() <= now,
    );
    return { mastered: mine.length, due: due.length };
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="Mentor cohort view"
        title={(cohort?.name as string) ?? "Your cohort"}
        description={
          <p>
            {profile.display_name} — every learner in this cohort, with XP and level derived from the
            ledger, mastered skills out of {curriculum.skills.length}, reviews due now, and certificates.
          </p>
        }
      />
      <div className="flex flex-col gap-3">
        {(members ?? []).map((m) => {
          const uid = m.id as string;
          const sum = sumById.get(uid);
          const stats = statsFor(uid);
          const certCount = (certsAll ?? []).filter((c) => c.user_id === uid).length;
          return (
            <MeyCard key={uid}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.3rem", margin: 0 }}>
                  {m.display_name as string}
                  {uid === user.id ? " (you)" : ""}
                </h2>
                <p className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  {m.role as string}
                </p>
              </div>
              <p className="font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
                <strong style={{ color: "var(--mey-text)" }}>{formatNumber(Number(sum?.xp ?? 0))} XP</strong> · level{" "}
                <strong style={{ color: "var(--mey-accent)" }}>{Number(sum?.level ?? 1)}</strong> · mastered{" "}
                {stats.mastered}/{curriculum.skills.length} · due now {stats.due} · certificates {certCount}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {curriculum.skills.map((sk) => {
                  const row = (masteryAll ?? []).find((x) => x.user_id === uid && x.skill_id === sk.id);
                  const pct = row ? Math.round(Number(row.score) * 100) : 0;
                  return (
                    <span
                      key={sk.id}
                      className="rounded-full border px-2 py-0.5 font-mono text-[0.68rem]"
                      style={{
                        borderColor: pct >= 80 ? "var(--mey-success)" : "var(--mey-line)",
                        color: pct >= 80 ? "var(--mey-success)" : "var(--mey-text-muted)",
                      }}
                      title={`${sk.title}: ${pct}%`}
                    >
                      {sk.id} {pct}%
                    </span>
                  );
                })}
              </div>
            </MeyCard>
          );
        })}
      </div>
    </div>
  );
}
