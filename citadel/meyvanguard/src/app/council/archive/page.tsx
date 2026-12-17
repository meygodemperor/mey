import type { Metadata } from "next";
import Link from "next/link";
import { MeyArchiveTimeline, MeyCard, MeyTallyBar } from "@meymatrix/ui";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import { getCouncilData } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Archive",
  description: "Every closed decision — tallies, weight breakdowns, hash-chained snapshots. The public record.",
  alternates: { canonical: "/council/archive" },
};

/** The Council archive (PLAN §8.10): the platform-wide open ledger —
 *  hash-chained decisions with tally audit, mandate status, export. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ outcome?: string }>;
}) {
  const { outcome } = await searchParams;
  const data = await getCouncilData();
  const decisions = outcome ? data.decisions.filter((d) => d.outcome === outcome) : data.decisions;
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.sky,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.sky,
  } as React.CSSProperties;
  const filters = ["all", "passed", "failed", "no-quorum"] as const;

  return (
    <section className="vg-section" style={style}>
      <DirectionHeader
        element="sky"
        title="The Archive"
        accentLine="Every decision, kept in the open."
        intro="The public, permanent record: each closed matter with its weighted tally, quorum verdict, and a hash chained to the one before it. Tamper with history and the chain breaks — check it yourself."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((f) => (
            <Link
              key={f}
              href={f === "all" ? "/council/archive" : `/council/archive?outcome=${f}`}
              className="rounded-full px-3 py-1 text-xs font-semibold capitalize"
              style={(outcome ?? "all") === f
                ? { background: "var(--mey-text)", color: "var(--mey-bg)" }
                : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
            >
              {f === "all" ? "All outcomes" : f}
            </Link>
          ))}
          <span className="flex-1" />
          <a href="/api/archive?format=json" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Export JSON</a>
          <a href="/api/archive?format=csv" className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Export CSV</a>
        </div>

        {decisions.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>Nothing archived under this filter yet.</p>
        ) : (
          <>
            <MeyArchiveTimeline
              entries={decisions.map((d) => ({
                id: d.issueSlug,
                title: d.issueTitle,
                outcome: d.outcome,
                dateLabel: new Date(d.decidedAt).toLocaleDateString("en-ZA"),
                hashShort: d.snapshotHash ? d.snapshotHash.slice(0, 10) : undefined,
                href: `/council?issue=${d.issueSlug}`,
              }))}
            />
            <div className="grid gap-3">
              {decisions.map((d) => (
                <MeyCard key={d.issueSlug} className="p-5 text-left">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <Link href={`/council?issue=${d.issueSlug}`} className="font-semibold underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>
                      {d.issueTitle}
                    </Link>
                    <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
                      style={d.outcome === "passed" ? { background: "rgba(22,163,74,.18)", color: "#16a34a" } : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                      {d.outcome}
                    </span>
                    <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      {new Date(d.decidedAt).toLocaleString("en-ZA")}
                      {d.matterType ? ` · ${d.matterType}` : ""}
                      {d.authorityBasis ? ` · ${d.authorityBasis}` : ""}
                      {d.executionStatus ? ` · execution: ${d.executionStatus.replace("_", " ")}${d.ownerName ? ` (${d.ownerName})` : ""}` : ""}
                    </span>
                  </div>
                  <div className="mt-3 max-w-md">
                    <MeyTallyBar forW={d.forWeight} againstW={d.againstWeight} abstainW={d.abstainWeight} />
                  </div>
                  <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {d.participants} participants · quorum {d.quorumMet ? "met" : "not met"}
                    {d.snapshotHash ? (
                      <> · snapshot <span className="font-mono">#{d.snapshotHash.slice(0, 12)}…</span> · chain <span className="font-mono">{d.scopeChainKey}</span></>
                    ) : " · legacy record (pre-archive)"}
                  </p>
                  {d.reason && <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{d.reason}</p>}
                </MeyCard>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
