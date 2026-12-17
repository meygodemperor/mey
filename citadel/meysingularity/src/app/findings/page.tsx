import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTag } from "@meymatrix/ui";
import LabMandalaTabs from "@/components/LabMandalaTabs";
import { FindingCreateForm, FindingPublishButton } from "@/components/LabForms";
import { loadFindings } from "@/lib/server-data";
import { sessionProfile } from "@/lib/session";
import { formatDateShort } from "@/lib/format";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Findings",
  description: "Summaries the lab has published for anyone to read. Drafts stay inside the lab until their author publishes them.",
  alternates: { canonical: "/findings" },
};

export const dynamic = "force-dynamic";

/**
 * Findings — the one public seat. Published findings read for anyone
 * (RLS: published rows only for anon); signed-in lab members also see
 * drafts and can publish their own. The mandala card is hidden here
 * when signed out (no seat to route into without an account) — the
 * component routes picks to login-gated seats via the proxy anyway,
 * so it mounts only for members.
 */
export default async function FindingsPage() {
  const [all, profile] = await Promise.all([loadFindings(), sessionProfile()]);
  const published = all.filter((f) => f.published);
  const drafts = profile ? all.filter((f) => !f.published) : [];
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      {profile ? <LabMandalaTabs /> : null}
      <MeyPageHeader
        eye="abyss"
        kicker="Abyss · Findings & public notes"
        title="Findings."
        description={
          <p>
            Summaries the lab chose to publish — written by researchers, attributed by name. If a
            finding is not here, it is still a draft inside the lab.
          </p>
        }
      />

      <div className="grid gap-4">
        {published.length === 0 ? (
          <MeyCard>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Nothing published yet — {SITE.name} publishes here when a result is ready to read.
            </p>
          </MeyCard>
        ) : (
          published.map((f) => (
            <MeyCard key={f.id}>
              <div className="flex flex-wrap items-center gap-2">
                <MeyTag>Published{f.publishedAt ? ` ${formatDateShort(f.publishedAt)}` : ""}</MeyTag>
                <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>by {f.authorName}</span>
              </div>
              <h2 className="mt-2 text-lg font-bold">{f.title}</h2>
              <p className="mt-1 text-sm leading-relaxed">{f.summary}</p>
              {f.body ? (
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--mey-text-muted)" }}>
                  {f.body}
                </p>
              ) : null}
              {profile ? (
                <div className="mt-3">
                  <FindingPublishButton finding={f} />
                </div>
              ) : null}
            </MeyCard>
          ))
        )}
      </div>

      {profile ? (
        <>
          <section aria-labelledby="drafts" className="grid gap-4">
            <h2 id="drafts" className="text-lg font-bold">Lab drafts (members only)</h2>
            {drafts.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No drafts waiting.</p>
            ) : (
              drafts.map((f) => (
                <MeyCard key={f.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <MeyTag variant="outline">Draft</MeyTag>
                    <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      by {f.authorName} · {formatDateShort(f.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-bold">{f.title}</h3>
                  <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{f.summary}</p>
                  <div className="mt-3">
                    <FindingPublishButton finding={f} />
                  </div>
                </MeyCard>
              ))
            )}
          </section>

          <MeyCard>
            <h2 className="mb-3 font-bold">Write a finding (draft)</h2>
            <FindingCreateForm />
          </MeyCard>
        </>
      ) : null}
    </main>
  );
}
