import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import LabMandalaTabs from "@/components/LabMandalaTabs";
import { LinkAddForm, LinkDeleteButton } from "@/components/LabForms";
import {
  loadCharter,
  loadEvalSets,
  loadExperiments,
  loadFindings,
  loadLinks,
} from "@/lib/server-data";
import { formatDateShort } from "@/lib/format";
import type { LinkKind } from "@/lib/board-types";

export const metadata: Metadata = {
  title: "Research graph",
  description: "Links between experiments, evaluations, charter clauses, journal turns and findings.",
  alternates: { canonical: "/graph" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<LinkKind, string> = {
  experiment: "Experiment",
  eval: "Eval set",
  charter: "Charter revision",
  journal: "Journal turn",
  finding: "Finding",
};

export default async function GraphPage() {
  const [links, experiments, sets, docs, findings] = await Promise.all([
    loadLinks(),
    loadExperiments(),
    loadEvalSets(),
    loadCharter(),
    loadFindings(),
  ]);
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <LabMandalaTabs />
      <MeyPageHeader
        eye="cross"
        kicker="Sky · Research graph"
        title="Graph."
        description={
          <p>
            How the evidence connects: which experiment a score belongs to, which charter revision a
            finding cites, which turn a run recorded. Every link is drawn by a named researcher.
          </p>
        }
      />

      <div className="grid gap-3">
        {links.length === 0 ? (
          <MeyCard>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No links yet. Draw the first below.</p>
          </MeyCard>
        ) : (
          links.map((l) => (
            <MeyCard key={l.id}>
              <div className="flex flex-wrap items-center gap-2">
                <MeyTag>{KIND_LABEL[l.fromKind]}</MeyTag>
                <span className="font-semibold">{l.fromTitle}</span>
                <span aria-hidden="true" style={{ color: "var(--mey-accent)" }}>→</span>
                <MeyTag variant="secondary">{KIND_LABEL[l.toKind]}</MeyTag>
                <span className="font-semibold">{l.toTitle}</span>
              </div>
              {l.note ? <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{l.note}</p> : null}
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  linked by {l.createdByName} · {formatDateShort(l.createdAt)}
                </span>
                <LinkDeleteButton id={l.id} />
              </div>
            </MeyCard>
          ))
        )}
      </div>

      <MeyCard>
        <h2 className="mb-3 font-bold">Draw a link</h2>
        <LinkAddForm experiments={experiments} sets={sets} docs={docs} findings={findings} />
      </MeyCard>
    </main>
  );
}
