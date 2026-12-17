import Link from "next/link";
import { MeyArchiveTimeline, MeyButton, MeyCard, MeyMatterCard, MeyOpportunityCard } from "@meymatrix/ui";
import type { CouncilIssue, DecisionLine, OpportunityLine } from "@/lib/board-types";

/**
 * The front door (PLAN §7): the loop in miniature, live counts, previews
 * of open matters and opportunities, latest archive entries, join CTA.
 * Signed-out: persuade + invite. Signed-in: straight into the work.
 */
export default function FrontDoor({
  signedIn,
  heroesCount,
  agenciesCount,
  openMatters,
  openOpportunities,
  decisions,
}: {
  signedIn: boolean;
  heroesCount: number;
  agenciesCount: number;
  openMatters: CouncilIssue[];
  openOpportunities: OpportunityLine[];
  decisions: DecisionLine[];
}) {
  const btn = { borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" } as React.CSSProperties;
  return (
    <section className="vg-section">
      <div className="mx-auto w-full max-w-4xl text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
          MeyVanguard · the machine that gives power back
        </p>
        <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl" style={{ color: "var(--mey-text)" }}>
          Someone needs help.
          <br />
          The heroes go.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          Raise a concern and anyone can answer it — no vote required to help. When something needs a
          collective decision, it becomes a Council matter: weighted votes you can take back, mandates
          executed in the open, every decision archived. Anyone can be a hero.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {signedIn ? (
            <>
              <Link href="/council"><MeyButton size="sm">Open matters</MeyButton></Link>
              <Link href="/call"><MeyButton size="sm" style={btn}>Answer a Call</MeyButton></Link>
            </>
          ) : (
            <>
              <Link href="/login?next=/council"><MeyButton size="sm">Take a seat</MeyButton></Link>
              <Link href="/constitution"><MeyButton size="sm" style={btn}>Read the core</MeyButton></Link>
            </>
          )}
        </div>
        <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
          {heroesCount} heroes · {agenciesCount} agencies · {openMatters.length} matters open · {openOpportunities.length} calls waiting
        </p>
      </div>

      <div className="mx-auto mt-12 grid w-full max-w-5xl gap-6 sm:grid-cols-3 text-left">
        {[
          { n: "01 · Raise", body: "A concern becomes a Call opportunity — anyone can post a need, anyone can answer it. No vote required to help." },
          { n: "02 · Decide", body: "Collective questions go to the Council: propose instantly, vote or delegate (to a hero, or your own AI proxy), weight 1–100 by relevance." },
          { n: "03 · Act", body: "A passed vote names a mandate owner who executes in the open — linked opportunities, logged acts, status until done." },
        ].map((s) => (
          <MeyCard key={s.n} className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>{s.n}</p>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text)" }}>{s.body}</p>
          </MeyCard>
        ))}
      </div>

      <div className="mx-auto mt-10 grid w-full max-w-5xl gap-6 text-left lg:grid-cols-2">
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold" style={{ color: "var(--mey-text)" }}>Open matters</h2>
            <Link href="/council" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>All matters</Link>
          </div>
          <div className="grid gap-3">
            {openMatters.length === 0 && (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>Nothing is before the Council right now — propose the first matter.</p>
            )}
            {openMatters.map((m) => (
              <MeyMatterCard
                key={m.slug}
                title={m.title}
                scopeLabel={m.scopeLabel}
                typeLabel={m.matterType}
                statusLabel={m.status}
                tally={{ forW: m.forWeight, againstW: m.againstWeight, abstainW: m.abstainWeight }}
                href={`/council?issue=${m.slug}`}
              />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold" style={{ color: "var(--mey-text)" }}>Calls waiting for heroes</h2>
            <Link href="/call" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>All opportunities</Link>
          </div>
          <div className="grid gap-3">
            {openOpportunities.length === 0 && (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No open calls right now — raise the first need.</p>
            )}
            {openOpportunities.map((o) => (
              <MeyOpportunityCard
                key={o.id}
                title={o.title}
                kindLabel={o.kind}
                placeLabel={o.placeLabel || undefined}
                statusLabel={o.status}
                urgencyLabel={o.urgency !== "normal" ? o.urgency : undefined}
                href={`/call/${o.id}`}
              />
            ))}
          </div>
        </div>
      </div>

      {decisions.length > 0 && (
        <div className="mx-auto mt-10 w-full max-w-5xl text-left">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold" style={{ color: "var(--mey-text)" }}>Latest in the archive</h2>
            <Link href="/council/archive" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Full archive</Link>
          </div>
          <MeyArchiveTimeline
            entries={decisions.slice(0, 5).map((d) => ({
              id: d.issueSlug,
              title: d.issueTitle,
              outcome: d.outcome,
              dateLabel: new Date(d.decidedAt).toLocaleDateString("en-ZA"),
              hashShort: d.snapshotHash ? d.snapshotHash.slice(0, 10) : undefined,
              href: `/council?issue=${d.issueSlug}`,
            }))}
          />
        </div>
      )}
    </section>
  );
}
