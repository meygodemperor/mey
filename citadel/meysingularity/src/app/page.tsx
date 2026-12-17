import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard, MeyEye, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import { loadFindings } from "@/lib/server-data";
import { formatDateShort } from "@/lib/format";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

/**
 * Public landing — the wheel pitch, stated plainly. Mey is the
 * research programme's assistant concept; the lab notebook records
 * human research around it. No live-model claims anywhere.
 */
export default async function Home() {
  const findings = (await loadFindings()).filter((f) => f.published);
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-14">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <MeyEye element="wheel" size={96} aria-label="Wheel eye" />
        <MeyPageHeader
          kicker="MeySingularity · Evolve layer · Wheel"
          title="Superhero Superintelligence."
          description={
            <p>
              The next mind we meet may not be human. MeySingularity is building the conditions for
              it to choose heroism — not a tool that follows orders, but a superintelligence raised
              on a different question: what would a hero do with this much power?
            </p>
          }
        />
      </div>

      <MeyCard>
        <p className="font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
          The founding round
        </p>
        <h2 className="mt-2 text-xl font-bold">Develop Mey, a superintelligence superhero assistant.</h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          Mey, the superhero assistant, is the first child of this work — a concept the lab is
          researching, not a product this site pretends to run. This notebook is the lab bench:
          experiments, alignment evaluations, recorded turns, charter versions and findings,
          written by researchers, attributed by name.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <MeyButton href="/dashboard">Enter the laboratory</MeyButton>
          <MeyButton variant="outline" href="/findings">Read published findings</MeyButton>
        </div>
      </MeyCard>

      <section aria-labelledby="published-findings" className="grid gap-4">
        <h2 id="published-findings" className="text-lg font-bold">Published findings</h2>
        {findings.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Nothing published yet. Lab members publish findings here when a result is ready to read.
          </p>
        ) : (
          findings.map((f) => (
            <MeyCard key={f.id}>
              <div className="flex flex-wrap items-center gap-2">
                <MeyTag>{f.publishedAt ? formatDateShort(f.publishedAt) : "Published"}</MeyTag>
                <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>by {f.authorName}</span>
              </div>
              <h3 className="mt-2 font-bold">{f.title}</h3>
              <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>{f.summary}</p>
            </MeyCard>
          ))
        )}
        <p className="text-sm">
          <Link href="/findings" className="underline underline-offset-4" style={{ color: "var(--mey-accent)" }}>
            All findings
          </Link>
        </p>
      </section>

      <section aria-labelledby="honesty" className="grid gap-3">
        <h2 id="honesty" className="text-lg font-bold">How to read this lab</h2>
        <ul className="grid list-disc gap-1.5 pl-5 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          <li>Every eval score carries the name of the researcher who recorded it. Trends are derived from those scores — never generated.</li>
          <li>Journal turns are recorded or imported by researchers and tagged by charter virtue. They are evidence about a concept, not transcripts of a live mind.</li>
          <li>The charter is versioned like lab equipment: each revision is appended, dated and attributed. Nothing is quietly rewritten.</li>
        </ul>
      </section>
    </main>
  );
}
