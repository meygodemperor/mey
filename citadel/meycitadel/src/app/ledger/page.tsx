import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import SeatTabs from "@/components/SeatTabs";
import { KindTag } from "@/components/SeatBits";
import { myProfile } from "@/lib/session";
import { getLedger } from "@/lib/server-data";
import { formatDateShort, formatZar } from "@/lib/format";

export const metadata = {
  title: "Ledger — the house account",
  description: "The append-only cost ledger: stays, programmes and donations. Entries are written once and never edited.",
  alternates: { canonical: "/ledger" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function LedgerPage() {
  const [me, ledger] = await Promise.all([myProfile(), getLedger()]);
  const total = ledger.reduce((sum, l) => sum + l.amount_cents, 0);
  const byKind = new Map<string, number>();
  for (const l of ledger) byKind.set(l.kind, (byKind.get(l.kind) ?? 0) + l.amount_cents);

  return (
    <section className={SECTION}>
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="🕳 Abyss seat — Ledger"
        title="Every rand, written once"
        description={
          <p>
            The house ledger is append-only: a booking writes its stay row in the same breath, a
            cancellation writes its refund, and no row is ever edited or deleted.{" "}
            {me?.kind === "keeper" ? "You see the whole house account." : "You see your own account."}
          </p>
        }
      />

      <div className="mt-10 grid gap-4">
        <MeyCard>
          <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            Net position on this page
          </p>
          <p className="mt-1 mb-2 text-3xl font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            {formatZar(total)}
          </p>
          <div className="flex flex-wrap gap-2">
            {[...byKind.entries()].map(([kind, cents]) => (
              <span key={kind} className="inline-flex items-center gap-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                <KindTag kind={kind} /> {formatZar(cents)}
              </span>
            ))}
          </div>
        </MeyCard>

        {ledger.length === 0 && (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No entries yet. Book a room and the stay writes itself here.
          </p>
        )}
        <ul className="grid gap-2">
          {ledger.map((l) => (
            <li
              key={l.id}
              className="flex flex-wrap items-center gap-3 rounded border px-4 py-3"
              style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}
            >
              <KindTag kind={l.kind} />
              <span className="flex-1 text-sm" style={{ color: "var(--mey-text)" }}>
                {l.note}
                {l.person ? <span style={{ color: "var(--mey-text-muted)" }}> · {l.person.display_name}</span> : null}
              </span>
              <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                {formatDateShort(l.created_at)}
              </span>
              <strong
                className="font-mono text-sm"
                style={{ color: l.amount_cents < 0 ? "var(--mey-danger)" : "var(--mey-accent)" }}
              >
                {l.amount_cents < 0 ? "−" : ""}
                {formatZar(Math.abs(l.amount_cents))}
              </strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
