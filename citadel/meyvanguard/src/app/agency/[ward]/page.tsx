import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { MeyCard } from "@meymatrix/ui";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import { BackButton, ReportBackButton, ReportForm, TransitionButton } from "@/components/ReportActions";
import AgencyEvents from "@/components/AgencyEvents";
import { getWardDetail } from "@/lib/server-data";

export async function generateMetadata({ params }: { params: Promise<{ ward: string }> }): Promise<Metadata> {
  const { ward } = await params;
  const data = await getWardDetail(ward);
  if (!data) return { title: "Ward not found" };
  return {
    title: `${data.ward.name} Agency`,
    description: `${data.ward.name} — ${data.ward.heroes} heroes, ${data.ward.acts} verified acts, ${data.ward.openReports} open reports.`,
    alternates: { canonical: `/agency/${data.ward.slug}` },
  };
}

const STATUS_STYLE: Record<string, CSSProperties> = {
  reported: { background: "rgba(255, 210, 61, 0.16)", color: "#ffd23d" },
  triaged: { background: "rgba(255, 138, 181, 0.16)", color: "#ff8ab5" },
  "in-progress": { background: "rgba(77, 216, 255, 0.16)", color: "#4dd8ff" },
  resolved: { background: "rgba(46, 224, 106, 0.16)", color: "#2ee06a" },
};

/** Per-ward page — derived stats, member heroes, officers, services,
 *  open reports through the status machine, and ward events. */
export default async function Page({ params }: { params: Promise<{ ward: string }> }) {
  const { ward } = await params;
  const data = await getWardDetail(ward);
  if (!data) notFound();
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.earth,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.earth,
  } as CSSProperties;
  const muted = { color: "var(--mey-text-muted)" } as CSSProperties;

  return (
    <section className="vg-section" style={style}>
      <DirectionHeader
        element="earth"
        title={data.ward.name}
        accentLine="Your Agency, on the ground."
        intro={`${data.ward.region} — ${data.ward.heroes} heroes on the roll, ${data.ward.acts} verified acts, trend ${data.ward.trend}, ${data.ward.openReports} reports open.`}
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <MeyCard className="p-5 text-left sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>Heroes in this ward</p>
            {data.members.length === 0 ? (
              <p className="mt-2 text-sm" style={muted}>No heroes have set this ward yet.</p>
            ) : (
              <ul className="mt-2 grid gap-1.5 text-sm">
                {data.members.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/hero/${m.slug}`} className="font-semibold underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>{m.name}</Link>{" "}
                    <span style={muted}>{m.handle} · rank {m.rank}{m.corps ? ` · ${m.corps}` : ""}</span>
                  </li>
                ))}
              </ul>
            )}
            {data.officers.length > 0 && (
              <>
                <p className="mt-4 border-t pt-3 font-mono text-[10px] uppercase tracking-[0.25em]" style={{ ...muted, borderColor: "var(--mey-line)" }}>Officers · stewardship</p>
                <ul className="mt-2 grid gap-1.5 text-sm">
                  {data.officers.map((o, i) => (
                    <li key={i} style={muted}>
                      <Link href={`/hero/${o.heroSlug}`} className="font-semibold underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>{o.heroName}</Link>{" "}
                      — {o.office} · {o.agencyName}{o.note ? <span className="block text-xs">{o.note}</span> : null}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </MeyCard>

          <MeyCard className="p-5 text-left sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>Service board</p>
            <ul className="mt-2">
              {data.services.map((s, i) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  style={i > 0 ? { borderTop: "1px solid var(--mey-line)" } : undefined}>
                  <span style={{ color: "var(--mey-text)" }}>{s.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[11px]" style={muted}>{s.whenLabel}</span>
                    <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold" style={STATUS_STYLE[s.status] ?? { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>{s.status}</span>
                    <BackButton service={s} signedIn={data.signedIn} />
                  </span>
                </li>
              ))}
            </ul>
          </MeyCard>
        </div>

        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>Fault board · reported → triaged → in-progress → resolved</p>
          {data.reports.length === 0 ? (
            <p className="mt-2 text-sm" style={muted}>Clean board — nothing reported.</p>
          ) : (
            <ul className="mt-2">
              {data.reports.map((r, i) => (
                <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"
                  style={i > 0 ? { borderTop: "1px solid var(--mey-line)" } : undefined}>
                  <span className="min-w-0">
                    <span className="font-semibold" style={{ color: "var(--dir-accent)" }}>{r.serviceName}: </span>
                    <span style={muted}>{r.detail}</span>{" "}
                    <span className="font-mono text-[10px]" style={muted}>· {r.reporterName}{r.lastActorName ? ` · moved by ${r.lastActorName}` : ""}</span>
                    {r.photoUrl && (
                      <a href={r.photoUrl} target="_blank" rel="noreferrer" className="font-mono text-[10px] underline underline-offset-4" style={muted}> photo</a>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px]" style={muted}>{r.whenLabel}</span>
                    <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold" style={STATUS_STYLE[r.status] ?? { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>{r.status}</span>
                    <ReportBackButton reportId={r.id} backs={r.backs} mine={r.myBack} signedIn={data.signedIn} />
                    {data.signedIn && (r.canAdvance || r.canReopen) && <TransitionButton reportId={r.id} status={r.status} canReopen={r.canReopen} />}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </MeyCard>

        <AgencyEvents events={data.events} signedIn={data.signedIn} />
        <ReportForm services={data.services} signedIn={data.signedIn} wards={[data.ward]} defaultWardSlug={data.ward.slug} />
      </div>
    </section>
  );
}
