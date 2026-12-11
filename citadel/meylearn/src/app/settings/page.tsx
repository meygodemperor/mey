import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { BADGE_LABELS, levelForXp, nextLevelAt } from "@/lib/learn";
import { loadLearnerStates, requireSeat } from "@/lib/server-data";
import { formatNumber } from "@/lib/format";
import ModeSwitcher from "@/components/ModeSwitcher";
import SignOutButton from "@/components/SignOutButton";
import SyncStatus from "@/components/SyncStatus";

export default async function SettingsPage() {
  const { client, user, profile } = await requireSeat();
  const s = await loadLearnerStates(client, user.id);
  const { data: ledger } = await client
    .from("meylearn_points_ledger")
    .select("delta,reason,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(8);
  const { data: cohort } = profile.cohort_id
    ? await client.from("meylearn_cohorts").select("name").eq("id", profile.cohort_id).maybeSingle()
    : { data: null };
  const nextAt = nextLevelAt(s.xp);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="Settings"
        title="Your seat"
        description={
          <p>
            {profile.display_name} · {profile.role}
            {cohort ? ` · ${cohort.name as string}` : ""} · level {levelForXp(s.xp)} at {formatNumber(s.xp)} XP
            {nextAt ? ` (next level at ${formatNumber(nextAt)} XP)` : ""}.
          </p>
        }
      />

      <MeyCard>
        <div className="flex flex-col gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.35rem", margin: 0 }}>Light</h2>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Chalkboard is the dark register (deep green board); Paper is the warm light register.
          </p>
          <ModeSwitcher />
        </div>
      </MeyCard>

      <MeyCard>
        <div className="flex flex-col gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.35rem", margin: 0 }}>Offline &amp; sync</h2>
          <SyncStatus />
        </div>
      </MeyCard>

      <MeyCard>
        <div className="flex flex-col gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.35rem", margin: 0 }}>Badges</h2>
          <ul className="m-0 flex flex-col gap-1.5 pl-5 text-sm">
            {s.badges.map((b) => (
              <li key={b.badge}>
                <strong>{BADGE_LABELS[b.badge]?.label ?? b.badge}</strong>{" "}
                <span className="font-mono text-xs" style={{ color: b.earned ? "var(--mey-success)" : "var(--mey-text-muted)" }}>
                  {b.earned ? "earned" : "not yet"}
                </span>{" "}
                <span style={{ color: "var(--mey-text-muted)" }}>— {BADGE_LABELS[b.badge]?.blurb}</span>
              </li>
            ))}
          </ul>
        </div>
      </MeyCard>

      <MeyCard>
        <div className="flex flex-col gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.35rem", margin: 0 }}>Recent XP ledger</h2>
          {(ledger ?? []).length === 0 ? (
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>No XP yet — answer an exercise.</p>
          ) : (
            <ul className="m-0 flex flex-col gap-1 font-mono text-sm">
              {(ledger ?? []).map((l, i) => (
                <li key={i}>
                  <strong style={{ color: Number(l.delta) >= 0 ? "var(--mey-accent)" : "var(--mey-danger)" }}>
                    {Number(l.delta) >= 0 ? "+" : ""}
                    {l.delta as number}
                  </strong>{" "}
                  {l.reason as string}{" "}
                  <span style={{ color: "var(--mey-text-muted)" }}>
                    {new Date(l.created_at as string).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            The ledger is append-only; XP totals, levels and badges are all derived from it.
          </p>
        </div>
      </MeyCard>

      <MeyCard>
        <div className="flex flex-col items-start gap-3">
          <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.35rem", margin: 0 }}>Account</h2>
          <p className="m-0 font-mono text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {user.email}
          </p>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Demo seat: learner@meylearn.demo / mentor@meylearn.demo (passwords on the login page).
          </p>
          <SignOutButton />
        </div>
      </MeyCard>
    </div>
  );
}
