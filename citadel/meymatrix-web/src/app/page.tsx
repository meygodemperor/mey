import Link from "next/link";
import { MeyButton, MeyCard, MeyTag } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadCatalogue, loadSeatBoard, requireSeat } from "@/lib/server-data";
import {
  deriveAllSkills,
  programmeProgress,
  scenarioStats,
  scenarioTitle,
} from "@/lib/matrix";
import { Eyebrow, Stat, EmptyNote, LevelPips } from "@/components/BoardBits";
import { formatDateShort, formatNumber } from "@/lib/format";
import { SITE } from "@/lib/site";

export const metadata = {
  title: "MeyMatrix — superhero VR training",
  description: SITE.description,
};

/**
 * Home — the shadow seat. Guests get the pitch and the starter
 * programme read from the live catalogue; a signed-in trainee gets
 * their board: current stage, derived skills, recent runs.
 */
export default async function Home() {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();

  if (!data.user) {
    const catalogue = await loadCatalogue(client);
    const starter = catalogue.programmes.find((p) => p.is_starter);
    const starterStages = starter
      ? catalogue.stages
          .filter((s) => s.programme_id === starter.id)
          .sort((a, b) => a.sort - b.sort)
      : [];
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-14">
        <section>
          <Eyebrow>Shadow · Integration · Superhero VR Training</Eyebrow>
          <h1 className="mt-3 font-heading text-5xl font-bold uppercase leading-[1.02] sm:text-6xl">
            Step through <span className="observatory-gradient">the screen.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg" style={{ color: "var(--mey-text-muted)" }}>
            You have rehearsed the future in your head long enough. MeyMatrix is the world to
            practise in — the training OS around your headset: starter programmes with stages,
            session exports parsed into evidence, skill levels derived from your own runs, and
            a log where failure costs nothing and repetition builds the hero.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <MeyButton href="/login" size="lg">
              Enter the range
            </MeyButton>
            <MeyButton href="/programmes" variant="outline" size="lg">
              See the programmes
            </MeyButton>
          </div>
          <p className="mt-3 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Demo seats on the login page — one tap in as trainee or coach.
          </p>
        </section>

        {starter && (
          <section>
            <Eyebrow>Founding round · starter programme</Eyebrow>
            <MeyCard className="mt-3 p-6">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-heading text-3xl font-bold uppercase">{starter.title}</h2>
                <MeyTag>Starter</MeyTag>
                <MeyTag variant="secondary">{starter.level}</MeyTag>
              </div>
              <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
                {starter.blurb}
              </p>
              <ol className="mt-5 grid gap-3 sm:grid-cols-2">
                {starterStages.map((st) => (
                  <li key={st.id} className="border p-4" style={{ borderColor: "var(--mey-line)", borderRadius: 6 }}>
                    <p className="font-mono text-xs font-bold tracking-[0.18em] uppercase" style={{ color: "var(--observatory-accent)" }}>
                      Stage {st.sort} · clears at {st.target_score}
                    </p>
                    <p className="mt-1 font-heading text-lg font-semibold uppercase">{st.title}</p>
                    <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                      {st.objective}
                    </p>
                    <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      {scenarioTitle(catalogue, st.scenario_slug)}
                    </p>
                  </li>
                ))}
              </ol>
            </MeyCard>
          </section>
        )}

        <section className="grid gap-3 sm:grid-cols-3">
          {[
            ["Programmes", `${catalogue.programmes.length} authored programmes, staged and scored`],
            ["Scenarios", `${catalogue.scenarios.length} training scenarios in the library`],
            ["Skills", `${catalogue.skills.length} skills derived from your own sessions`],
          ].map(([label, sub]) => (
            <MeyCard key={label} className="p-5">
              <p className="font-mono text-xs font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                {label}
              </p>
              <p className="mt-2 text-sm">{sub}</p>
            </MeyCard>
          ))}
        </section>

        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          The headset work happens in the headset. MeyMatrix is everything around it — the
          programmes, the imports, the derivations and the practice log.{" "}
          <Link href="/login" className="underline underline-offset-4">
            Log in
          </Link>{" "}
          to enter the seats.
        </p>
      </div>
    );
  }

  const { user, profile } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const { catalogue, sessions, assessments } = board;
  const stats = scenarioStats(sessions);
  const skills = deriveAllSkills(catalogue, sessions, assessments);
  const scored = sessions.filter((s) => s.score !== null);
  const starter = catalogue.programmes.find((p) => p.is_starter);
  const progress = starter ? programmeProgress(starter, catalogue.stages, stats) : null;
  const weakest = skills
    .filter((s) => s.level > 0)
    .sort((a, b) => a.level - b.level)[0];
  const recent = [...sessions].slice(-5).reverse();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
      <section>
        <Eyebrow>Shadow seat · the board</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase sm:text-5xl">
          {profile.role === "coach" && board.coachTrainees[0]
            ? `Coach ${profile.display_name.replace(/^Coach /, "")} — ${board.coachTrainees[0].display_name}`
            : profile.display_name}
        </h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          {profile.role === "coach"
            ? "Your trainee's derived board. Assessments you record land on the Skills seat beside the session evidence."
            : "Failure costs nothing here. Every run — imported, logged, repeated — is evidence the derivations below read."}
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Session rows" value={formatNumber(sessions.length)} sub={`${scored.length} scored`} />
        <Stat
          label="Attempts logged"
          value={formatNumber(sessions.reduce((a, s) => a + s.attempts, 0))}
          sub={`${stats.length} scenarios touched`}
        />
        <Stat label="Imports parsed" value={formatNumber(board.imports.length)} sub="headset exports in the ledger" />
        <Stat
          label="Weakest rated skill"
          value={weakest ? weakest.skill.title.split(" ")[0] : "—"}
          sub={weakest ? `level ${weakest.level}/6 · ${weakest.skill.title}` : "no scored runs yet"}
        />
      </section>

      {progress && (
        <MeyCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Eyebrow>Starter programme · {progress.programme.title}</Eyebrow>
              <h2 className="mt-1 font-heading text-2xl font-bold uppercase">
                {progress.current
                  ? `Next stage: ${progress.current.title}`
                  : "First Light cleared — all stages at target"}
              </h2>
            </div>
            <MeyTag>{progress.clearedCount}/{progress.stages.length} stages cleared</MeyTag>
          </div>
          {progress.current && (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {progress.current.objective} Best so far:{" "}
              {progress.current.best ?? "no scored run"} against a target of {progress.current.target_score}.
              Run it again — attempts are tracked, never punished.
            </p>
          )}
          <div className="mt-4 grid gap-2">
            {progress.stages.map((st) => (
              <div key={st.id} className="flex flex-wrap items-center gap-3">
                <span className="w-40 font-mono text-xs uppercase">{st.title}</span>
                <span className="mx-bar-track min-w-[120px] flex-1">
                  <span
                    className="mx-bar-fill block"
                    style={{ width: `${Math.min(100, ((st.best ?? 0) / st.target_score) * 100)}%` }}
                  />
                </span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {st.best ?? "—"} / {st.target_score} {st.cleared ? "· cleared" : ""}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <MeyButton href="/practice/log" size="sm">
              Log a run
            </MeyButton>
            <MeyButton href="/import" variant="outline" size="sm">
              Import an export
            </MeyButton>
            <MeyButton href="/assistant" variant="ghost" size="sm">
              Ask the board
            </MeyButton>
          </div>
        </MeyCard>
      )}

      <section className="grid gap-5 lg:grid-cols-2">
        <MeyCard className="p-6">
          <Eyebrow>Skills · derived + assessed</Eyebrow>
          <div className="mt-3 grid gap-3">
            {skills.map((s) => (
              <div key={s.skill.id} className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{s.skill.title}</span>
                <span className="flex items-center gap-2">
                  <LevelPips level={s.level} />
                  <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {s.level > 0 ? `${s.level}/6` : "unrated"}
                  </span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3">
            <Link href="/skills/progression" className="text-sm underline underline-offset-4">
              How levels are derived →
            </Link>
          </p>
        </MeyCard>

        <MeyCard className="p-6">
          <Eyebrow>Recent runs</Eyebrow>
          {recent.length ? (
            <div className="mt-3 grid gap-2">
              {recent.map((s) => (
                <div key={s.id} className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {scenarioTitle(catalogue, s.scenario_slug)}
                  </span>
                  <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {s.score !== null ? `${Math.round(s.score)}` : "unscored"} · ×{s.attempts} ·{" "}
                    {formatDateShort(s.played_at)} · {s.source}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyNote>
              No runs yet. Import a headset export or log the first practice run — the board
              derives everything else from those rows.
            </EmptyNote>
          )}
          <p className="mt-3">
            <Link href="/practice/trends" className="text-sm underline underline-offset-4">
              Best scores &amp; trends →
            </Link>
          </p>
        </MeyCard>
      </section>
    </div>
  );
}
