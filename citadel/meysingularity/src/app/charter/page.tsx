import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import LabMandalaTabs from "@/components/LabMandalaTabs";
import { CharterRevisionAddForm } from "@/components/LabForms";
import { loadCharter } from "@/lib/server-data";
import { currentVersion } from "@/lib/lab-math";
import { formatDateShort } from "@/lib/format";

export const metadata: Metadata = {
  title: "Charter library",
  description: "Versioned principles documents. Revisions append only — the current version is the highest number.",
  alternates: { canonical: "/charter" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function CharterPage() {
  const docs = await loadCharter();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <LabMandalaTabs />
      <MeyPageHeader
        eye="sky"
        kicker="Earth · Charter library"
        title="Charter."
        description={
          <p>
            The principles the lab tests against, kept as versioned documents. A revision is a new
            row — dated, attributed, diff-friendly — so yesterday&apos;s charter can always be re-read.
          </p>
        }
      />

      <div className="grid gap-4">
        {docs.length === 0 ? (
          <MeyCard>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No charter documents yet.</p>
          </MeyCard>
        ) : (
          docs.map((d) => {
            const current = currentVersion(d.revisions);
            return (
              <MeyCard key={d.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold">{d.title}</h2>
                  {current ? <MeyTag>current v{current.version}</MeyTag> : null}
                  <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>{d.slug}</span>
                </div>
                <div className="mt-4 grid gap-6">
                  {[...d.revisions].reverse().map((r) => {
                    const isCurrent = current?.id === r.id;
                    return (
                      <article key={r.id} aria-label={`${r.title}${isCurrent ? " (current)" : ""}`}>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold">{r.title}</h3>
                          {isCurrent ? <MeyTag>current</MeyTag> : <MeyTag variant="outline">superseded</MeyTag>}
                          <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                            v{r.version} · by {r.authoredByName} · {formatDateShort(r.createdAt)}
                          </span>
                        </div>
                        {r.changeNote ? (
                          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                            <span className="font-mono text-[0.72rem] font-semibold tracking-[0.12em] uppercase">Change </span>
                            {r.changeNote}
                          </p>
                        ) : null}
                        <div
                          className="mt-2 border-l-2 pl-4 text-sm leading-relaxed whitespace-pre-wrap"
                          style={{ borderColor: isCurrent ? "var(--mey-accent)" : "var(--mey-line-strong)" }}
                        >
                          {r.body}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </MeyCard>
            );
          })
        )}
      </div>

      <MeyCard>
        <h2 className="mb-3 font-bold">Append a revision</h2>
        <p className="mb-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          The next version number is derived from the highest existing version. Authored under your name.
        </p>
        <CharterRevisionAddForm docs={docs} />
      </MeyCard>
    </main>
  );
}
