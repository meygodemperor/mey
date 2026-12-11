import { MeyButton, MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import { CAMPAIGNS, fmtMarks, progressPct, type Campaign } from "@/lib/content";

export const metadata = { title: "Campaigns" };

const STATUS_META: Record<Campaign["status"], { label: string; variant: "default" | "secondary" | "outline" }> = {
  open: { label: "Open", variant: "default" },
  closing: { label: "Closing soon", variant: "secondary" },
  funded: { label: "Funded", variant: "default" },
};

export default function CampaignsPage() {
  const totalRaised = CAMPAIGNS.reduce((sum, c) => sum + c.raised, 0);
  const totalGoal = CAMPAIGNS.reduce((sum, c) => sum + c.goal, 0);
  const totalPct = progressPct(totalRaised, totalGoal);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Abyss · Campaigns"
        title="Relief campaigns, funded by the coast."
        description="When the storm bell rings, the club's money moves first and asks questions later. These are the live campaigns — lamps to relight, stores to stock, kits to pack — counted in marks and carried by hand."
      />

      <section aria-label="Campaign season totals" className="grid gap-4 rounded-xl border p-5 sm:grid-cols-[1fr_auto] sm:items-center" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)" }}>
        <div>
          <p className="font-heading text-3xl font-semibold">
            <span style={{ color: "var(--mey-accent)" }}>{fmtMarks(totalRaised)}</span>{" "}
            <span style={{ color: "var(--mey-text-muted)" }}>/ {fmtMarks(totalGoal)} marks this season</span>
          </p>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            One campaign fully funded, two closing inside the week. Every mark is chalked on the tower door as it lands.
          </p>
        </div>
        <p className="font-heading text-5xl font-semibold" style={{ color: "var(--mey-accent)" }}>{totalPct}%</p>
      </section>

      <section aria-label="Campaigns" className="grid gap-4 sm:grid-cols-2">
        {CAMPAIGNS.map((c) => {
          const pct = progressPct(c.raised, c.goal);
          const meta = STATUS_META[c.status];
          return (
            <MeyCard key={c.id} className="h-full">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-heading text-2xl leading-tight font-semibold">{c.title}</h2>
                <MeyTag variant={meta.variant}>{meta.label}</MeyTag>
              </div>
              <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>{c.blurb}</p>
              <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>{c.detail}</p>

              <div className="mt-5">
                <div
                  role="img"
                  aria-label={`${pct}% funded: ${fmtMarks(c.raised)} of ${fmtMarks(c.goal)} marks`}
                  className="h-2.5 overflow-hidden rounded-full"
                  style={{ background: "var(--mey-surface-muted)" }}
                >
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--mey-accent)" }} />
                </div>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm">
                    <strong style={{ color: "var(--mey-accent)" }}>{fmtMarks(c.raised)}</strong>{" "}
                    <span style={{ color: "var(--mey-text-muted)" }}>of {fmtMarks(c.goal)} marks · {pct}%</span>
                  </p>
                  <p className="font-mono text-xs tracking-[0.1em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                    {c.donors} hands · {c.daysLeft}
                  </p>
                </div>
              </div>

              {c.status === "funded" ? (
                <p className="mt-4 text-sm font-semibold" style={{ color: "var(--mey-success)" }}>
                  Fully funded — June has already labelled the shelves.
                </p>
              ) : (
                <MeyButton size="sm" variant="secondary" href="/council" className="mt-4">
                  {c.id === "relight-sable-steps" ? "Read the Council proposal" : "See it before the Council"}
                </MeyButton>
              )}
            </MeyCard>
          );
        })}
      </section>
    </div>
  );
}
