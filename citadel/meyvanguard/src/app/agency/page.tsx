import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard } from "@meymatrix/ui";
import { AgencySection } from "@/components/LandingSections";
import { ReportForm } from "@/components/ReportActions";
import AgencyEvents, { EventForm } from "@/components/AgencyEvents";
import { FoundAgencyForm } from "@/components/AllianceForms";
import { directionPage } from "@/lib/directions";
import { getAgencyData, getAllianceData } from "@/lib/server-data";

const spec = directionPage("earth");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/agency" },
};

const STATUSES = ["all", "reported", "triaged", "in-progress", "resolved"] as const;

/** The agency seat — ward service board (status machine), ward
 *  directory with derived stats, events + RSVPs, the report form. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ward?: string; status?: string }>;
}) {
  const params = await searchParams;
  const [data, alliance] = await Promise.all([
    getAgencyData({ wardSlug: params.ward, status: params.status }),
    getAllianceData(),
  ]);
  return (
    <>
      <AgencySection data={data} />
      <div className="mx-auto grid w-full max-w-4xl gap-4 px-6 pb-6" style={{ "--dir-accent": "#cc00ff" } as React.CSSProperties}>
        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Agencies · local crews of heroes</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {alliance.agencies.map((a) => (
              <li key={a.id} className="border-t pt-2 text-sm" style={{ borderColor: "var(--mey-line)" }}>
                <strong style={{ color: "var(--mey-text)" }}>{a.name}</strong>
                <span style={{ color: "var(--mey-text-muted)" }}> · {a.placeLabel || a.wardName || "place to be set"} · {a.members} heroes · {a.acts} acts{a.status !== "active" ? ` · ${a.status}` : ""}</span>
                {a.purpose && <p className="mt-0.5 text-xs" style={{ color: "var(--mey-text-muted)" }}>{a.purpose}</p>}
              </li>
            ))}
          </ul>
          {alliance.agencies.length === 0 && (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No Agencies yet — found the first crew below.</p>
          )}
        </MeyCard>
        <FoundAgencyForm signedIn={data.signedIn} />
      </div>
      <div className="mx-auto grid w-full max-w-4xl gap-4 px-6 pb-4" style={{ "--dir-accent": "#cc00ff" } as React.CSSProperties}>
        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Ward directory · derived from the roll</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {STATUSES.map((s) => (
              <Link key={s} href={s === "all" ? `/agency?ward=${data.wardSlug}` : `/agency?ward=${data.wardSlug}&status=${s}`}
                className="rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em]"
                style={data.statusFilter === s
                  ? { background: "var(--mey-text)", color: "var(--mey-bg)", borderColor: "transparent" }
                  : { borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                {s === "all" ? "All states" : s}
              </Link>
            ))}
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {data.wards.map((w) => (
              <li key={w.id} className="border-t pt-2 text-sm" style={{ borderColor: "var(--mey-line)" }}>
                <Link href={`/agency/${w.slug}`} className="font-semibold underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>{w.name}</Link>{" "}
                <span style={{ color: "var(--mey-text-muted)" }}>
                  · {w.heroes} heroes · {w.acts} acts · trend {w.trend} · {w.openReports} open
                </span>
              </li>
            ))}
          </ul>
        </MeyCard>
        <ReportForm services={data.allServices} signedIn={data.signedIn} wards={data.wards} defaultWardSlug={data.wardSlug} />
        <AgencyEvents events={data.events} signedIn={data.signedIn} />
        <EventForm wards={data.wards} signedIn={data.signedIn} defaultWardId={data.wards.find((w) => w.slug === data.wardSlug)?.id} />
      </div>
    </>
  );
}
