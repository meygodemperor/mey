import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { formatDateShort, formatNumber } from "@/lib/format";
import { getLedgerForHero, getVerifiedDeeds } from "@/lib/server-data";
import { sessionHero } from "@/lib/session";
import { DeedCard } from "@/components/DeedCard";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Archive — verified record & your statement",
  description: "The permanent verified-deed record and your personal Hero Points statement.",
  alternates: { canonical: "/archive" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16";

export default async function ArchivePage() {
  const session = await sessionHero();
  if (!session) redirect("/login?next=%2Farchive");
  const me = session.hero;
  const [verified, ledger] = await Promise.all([getVerifiedDeeds(30), getLedgerForHero(me.id)]);
  const total = ledger.reduce((s, r) => s + r.points, 0);

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyhero_deeds", "meyhero_ledger"]} />
      <MeyPageHeader
        align="left"
        kicker="🕳 Abyss seat"
        title="Archive — the verified record"
        description={
          <p>
            Everything sealed by quorum lives here permanently, gold-rimmed. Below it, your
            own points statement — every mint and adjustment, in order.
          </p>
        }
      />

      <div className="mt-10">
        <h2 className="mb-4 text-xl font-bold" style={{ color: "var(--mey-text)" }}>
          Verified record
        </h2>
        {verified.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Nothing sealed yet — quorum is the gate, and the gate is patient.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {verified.map((d) => (
              <DeedCard key={d.id} deed={d} signedIn myHeroId={me.id} />
            ))}
          </div>
        )}
      </div>

      <div className="mt-14">
        <MeyPageHeader
          align="left"
          title="My points statement"
          description={
            <p>
              Balance {formatNumber(total)} pts · {ledger.length} entr{ledger.length === 1 ? "y" : "ies"} ·
              append-only; corrections land as new adjust rows, never edits.
            </p>
          }
        />
        <MeyCard className="mt-6 overflow-hidden" style={{ padding: 0 }}>
          {ledger.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No ledger entries yet — a verified deed writes the first line.
            </p>
          ) : (
            ledger.map((row, i) => (
              <div
                key={row.id}
                className={`flex items-center gap-3 px-5 py-3 text-sm${i > 0 ? " border-t" : ""}`}
                style={{ borderColor: "var(--mey-line)" }}
              >
                <span className="w-24 shrink-0 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {formatDateShort(row.created_at)}
                </span>
                <span className="min-w-0 flex-1 truncate" style={{ color: "var(--mey-text)" }}>
                  {row.note || (row.kind === "mint" ? "Verified deed" : "Adjustment")}
                </span>
                <span
                  className="shrink-0 font-mono text-[11px] uppercase"
                  style={{ color: row.kind === "mint" ? "var(--mey-warning)" : "var(--mey-text-muted)" }}
                >
                  {row.kind}
                </span>
                <span
                  className="w-16 shrink-0 text-right font-mono font-bold"
                  style={{ color: row.points >= 0 ? "var(--mey-warning)" : "var(--mey-danger)" }}
                >
                  {row.points >= 0 ? "+" : ""}
                  {formatNumber(row.points)}
                </span>
              </div>
            ))
          )}
        </MeyCard>
      </div>
    </section>
  );
}
