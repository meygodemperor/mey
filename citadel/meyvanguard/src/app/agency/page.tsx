import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard } from "@meymatrix/ui";
import { AgencySection } from "@/components/LandingSections";
import DirectionTail from "@/components/DirectionTail";
import { ReportForm } from "@/components/ReportActions";
import AgencyEvents, { EventForm } from "@/components/AgencyEvents";
import { directionPage } from "@/lib/directions";
import { getAgencyData } from "@/lib/server-data";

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
  const data = await getAgencyData({ wardSlug: params.ward, status: params.status });
  return (
    <>
      <AgencySection data={data} />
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
      <DirectionTail spec={spec} />
    </>
  );
}
