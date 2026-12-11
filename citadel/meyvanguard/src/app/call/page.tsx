import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import DirectionTail from "@/components/DirectionTail";
import CallBoard, { CreateSquadForm, SquadPool } from "@/components/CallBoard";
import { directionPage } from "@/lib/directions";
import { getCallData } from "@/lib/server-data";

const spec = directionPage("air");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/call" },
};

/** The call seat — squad directory with ward/corps/search filters
 *  (server-read), create-a-squad, and the raise-hand pool. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ward?: string; corps?: string; q?: string }>;
}) {
  const params = await searchParams;
  const data = await getCallData({ ward: params.ward, corps: params.corps, q: params.q });
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.air,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.air,
  } as React.CSSProperties;
  return (
    <>
      <section className="vg-section" style={style}>
        <DirectionHeader element="air" title="The Call" accentLine="Squad up with other heroes."
          intro="A Squad is a team of heroes inside your Agency, formed around a campaign. Find your people here — or raise your hand and let them find you." />
        <div className="mx-auto grid w-full max-w-4xl gap-4">
          <MeyCard className="p-4 text-left sm:p-5">
            <form method="get" action="/call" className="flex flex-wrap items-end gap-3">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="call-ward">Ward</MeyLabel>
                <MeySelect id="call-ward" name="ward" defaultValue={data.filter.ward}>
                  <option value="">All wards</option>
                  {data.wards.map((w) => <option key={w.id} value={w.slug}>{w.name}</option>)}
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="call-corps">Corps</MeyLabel>
                <MeySelect id="call-corps" name="corps" defaultValue={data.filter.corps}>
                  <option value="">All corps</option>
                  {data.corpsList.map((c) => <option key={c} value={c}>{c}</option>)}
                </MeySelect>
              </div>
              <div className="grid min-w-[12rem] flex-1 gap-1.5">
                <MeyLabel htmlFor="call-q">Search squads</MeyLabel>
                <MeyInput id="call-q" name="q" defaultValue={data.filter.q} placeholder="water, patrols, kitchen…" />
              </div>
              <MeyButton type="submit" size="sm">Filter</MeyButton>
              {(data.filter.ward || data.filter.corps || data.filter.q) && (
                <Link href="/call" className="pb-2 text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Clear</Link>
              )}
            </form>
          </MeyCard>

          <CallBoard squads={data.squads} signedIn={data.signedIn} />
          <CreateSquadForm wards={data.wards} signedIn={data.signedIn} />
          <SquadPool pool={data.pool} />
        </div>
      </section>
      <DirectionTail spec={spec} />
    </>
  );
}
