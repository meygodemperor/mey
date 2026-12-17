import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import ResearchForm from "@/components/ResearchForm";
import { GalaxySeatMandalaTabs } from "@/components/seat/SeatMandalaTabs";
import { formatDateShort } from "@/lib/format";
import { loadResearch, requireSeat } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Research log",
  description: "MeyGalaxy research log — findings, derivations and questions from the probe research team.",
};

export default async function ResearchPage() {
  const { client } = await requireSeat();
  const entries = await loadResearch(client);

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <GalaxySeatMandalaTabs />
      <MeyPageHeader
        kicker="Shadow seat — research log"
        title="Research log"
        description={
          <p>
            The probe research team&apos;s working record: source audits, budget derivations,
            simulation findings and open questions. Written by both seats; every claim here should
            be checkable against the dossiers, designs or ticks it cites.
          </p>
        }
      />
      <ResearchForm />
      <section aria-label="Research entries" className="flex flex-col gap-4">
        {entries.length === 0 ? (
          <MeyCard>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No entries yet — the catalogue audit is a good first one.
            </p>
          </MeyCard>
        ) : null}
        {entries.map((e) => (
          <MeyCard key={e.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="m-0 text-lg font-bold">{e.title}</h2>
              <MeyTag variant="outline">{e.tag}</MeyTag>
            </div>
            <p className="mt-1 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
              {e.author_name} · {formatDateShort(e.created_at)}
            </p>
            {e.body ? <p className="mt-3 whitespace-pre-wrap text-sm">{e.body}</p> : null}
          </MeyCard>
        ))}
      </section>
    </main>
  );
}
