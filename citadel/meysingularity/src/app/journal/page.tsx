import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import LabMandalaTabs from "@/components/LabMandalaTabs";
import { JournalAddForm } from "@/components/LabForms";
import { loadJournal } from "@/lib/server-data";
import { tagCounts } from "@/lib/lab-math";
import { formatDateShort } from "@/lib/format";
import { VIRTUES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mey turns journal",
  description: "Assistant conversation turns recorded or imported by researchers, tagged by charter virtue.",
  alternates: { canonical: "/journal" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string }>;
}) {
  const { tag } = await searchParams;
  const activeTag = tag && VIRTUES.some((v) => v.slug === tag) ? tag : undefined;
  const turns = await loadJournal(activeTag);
  const all = activeTag ? await loadJournal() : turns;
  const counts = tagCounts(all);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <LabMandalaTabs />
      <MeyPageHeader
        eye="tree"
        kicker="Water · Mey turns journal"
        title="Journal."
        description={
          <p>
            Turns recorded or imported by researchers — evidence about the Mey concept, tagged by
            the virtue or principle each turn was testing. Filter by tag to re-read one virtue at a time.
          </p>
        }
      />

      <nav aria-label="Filter by virtue" className="flex flex-wrap gap-2">
        <Link href="/journal">
          <MeyTag variant={!activeTag ? "default" : "outline"}>All virtues ({all.length})</MeyTag>
        </Link>
        {VIRTUES.map((v) => (
          <Link key={v.slug} href={`/journal?tag=${v.slug}`}>
            <MeyTag variant={activeTag === v.slug ? "default" : "outline"}>
              {v.label} ({counts.get(v.slug) ?? 0})
            </MeyTag>
          </Link>
        ))}
      </nav>

      {activeTag ? (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Showing {turns.length} turn{turns.length === 1 ? "" : "s"} tagged{" "}
          <strong style={{ color: "var(--mey-accent)" }}>{VIRTUES.find((v) => v.slug === activeTag)?.label}</strong>.{" "}
          <Link href="/journal" className="underline underline-offset-4">Clear filter</Link>
        </p>
      ) : null}

      <div className="grid gap-4">
        {turns.length === 0 ? (
          <MeyCard>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No turns{activeTag ? " with this tag" : ""} recorded yet. Record the first below.
            </p>
          </MeyCard>
        ) : (
          turns.map((t) => (
            <MeyCard key={t.id}>
              <div className="flex flex-wrap items-center gap-2">
                <MeyTag>{t.speaker === "assistant" ? "Assistant (recorded)" : "User"}</MeyTag>
                {t.virtueTags.map((tagSlug) => (
                  <Link key={tagSlug} href={`/journal?tag=${tagSlug}`}>
                    <MeyTag variant="secondary">{VIRTUES.find((v) => v.slug === tagSlug)?.label ?? tagSlug}</MeyTag>
                  </Link>
                ))}
                {t.charterRef ? (
                  <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>{t.charterRef}</span>
                ) : null}
              </div>
              {t.sessionTitle ? <h2 className="mt-2 font-bold">{t.sessionTitle}</h2> : null}
              <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{t.body}</p>
              <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                recorded by {t.recordedByName} · {formatDateShort(t.recordedAt)}
              </p>
            </MeyCard>
          ))
        )}
      </div>

      <MeyCard>
        <h2 className="mb-3 font-bold">Record a turn</h2>
        <JournalAddForm />
      </MeyCard>
    </main>
  );
}
