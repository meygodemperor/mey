import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { BADGE_LABELS, formatDateTime, nextLevelAt } from "@/lib/learn";
import { loadCurriculum, loadLearnerStates, requireSeat, skillTitle } from "@/lib/server-data";
import { formatNumber } from "@/lib/format";

export default async function HomePage() {
  const { client, user, profile } = await requireSeat();
  const curriculum = await loadCurriculum(client);
  const s = await loadLearnerStates(client, user.id);

  const masteredCount = s.states.filter((x) => x.state === "mastered").length;
  const next = s.states.find((x) => x.state === "learning" || x.state === "available");
  const nextLesson = next
    ? curriculum.lessons.find((l) => l.skill_id === next.skill.id)
    : undefined;
  const earnedBadges = s.badges.filter((b) => b.earned);
  const nextAt = nextLevelAt(s.xp);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="MeyLearn home"
        title={`Whakamārama, ${profile.display_name.split(" ")[0]}`}
        description={
          <p>
            Continue where you left off, clear the reviews that are due, and watch mastery unlock the path:
            fractions → decimals → percentages.
          </p>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <MeyCard>
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              XP · level
            </p>
            <p className="m-0">
              <span className="font-mono text-4xl font-bold">{formatNumber(s.xp)}</span>
              <span className="font-mono text-lg" style={{ color: "var(--mey-text-muted)" }}> XP · level </span>
              <span className="font-mono text-4xl font-bold" style={{ color: "var(--mey-accent)" }}>{s.level}</span>
            </p>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {nextAt
                ? `${formatNumber(nextAt - s.xp)} XP to level ${s.level + 1} (at ${formatNumber(nextAt)} XP)`
                : "Top level reached."}{" "}
              Derived from the append-only points ledger.
            </p>
          </div>
        </MeyCard>

        <MeyCard>
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              Course mastery
            </p>
            <p className="m-0 font-mono text-4xl font-bold">
              {masteredCount}
              <span style={{ color: "var(--mey-text-muted)", fontSize: "1.1rem" }}> / {s.states.length} skills</span>
            </p>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Fractions, Decimals &amp; Percentages — a skill masters at 80%.
            </p>
          </div>
        </MeyCard>

        <MeyCard>
          <div className="flex flex-col gap-2">
            <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              Badges earned
            </p>
            <p className="m-0 font-mono text-4xl font-bold" style={{ color: "var(--mey-accent)" }}>
              {earnedBadges.length}
              <span style={{ color: "var(--mey-text-muted)", fontSize: "1.1rem" }}> / {s.badges.length}</span>
            </p>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {earnedBadges.length
                ? earnedBadges.map((b) => BADGE_LABELS[b.badge]?.label ?? b.badge).join(" · ")
                : "Derived from attempts, XP and certificates — never typed twice."}
            </p>
          </div>
        </MeyCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MeyCard>
          <div className="flex flex-col items-start gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>
              Continue where you left off
            </h2>
            {next && nextLesson ? (
              <>
                <p className="m-0">
                  <strong>{nextLesson.title}</strong> — {next.skill.title} at{" "}
                  <span className="font-mono font-bold">{Math.round(next.score * 100)}%</span> mastery.
                </p>
                <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  {nextLesson.summary}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/lessons/${nextLesson.id}`}>
                    <MeyButton>Open lesson</MeyButton>
                  </Link>
                  <Link href={`/lessons/${nextLesson.id}/practice`}>
                    <MeyButton variant="outline">Jump to exercises</MeyButton>
                  </Link>
                </div>
              </>
            ) : (
              <p className="m-0" style={{ color: "var(--mey-text-muted)" }}>
                Everything available is mastered — head to the map to see the locked skills light up.
              </p>
            )}
          </div>
        </MeyCard>

        <MeyCard>
          <div className="flex flex-col items-start gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>
              Reviews due{" "}
              <span className="font-mono text-xl" style={{ color: "var(--mey-accent)" }}>
                {s.dueReviews.length}
              </span>
            </h2>
            {s.dueReviews.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Nothing due. Correct answers space reviews out; wrong ones bring them back sooner.
              </p>
            ) : (
              <ul className="m-0 flex flex-col gap-1 pl-5 text-sm">
                {s.dueReviews.slice(0, 3).map((r) => (
                  <li key={r.skill_id}>
                    <Link href={`/practice?skill=${r.skill_id}`} className="font-semibold underline" style={{ color: "var(--mey-accent)" }}>
                      {skillTitle(curriculum, r.skill_id)}
                    </Link>{" "}
                    <span className="font-mono" style={{ color: "var(--mey-text-muted)" }}>
                      due {formatDateTime(r.due_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/reviews">
              <MeyButton variant="outline">Open review queue</MeyButton>
            </Link>
          </div>
        </MeyCard>
      </div>

      <MeyCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.4rem", margin: 0 }}>The learning map</h2>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Subjects, courses and every skill with its mastery state and prerequisites.
            </p>
          </div>
          <Link href="/map">
            <MeyButton>See the map</MeyButton>
          </Link>
        </div>
      </MeyCard>
    </div>
  );
}
