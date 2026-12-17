import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import OpportunityDetailView from "@/components/OpportunityDetail";
import { SquadPool } from "@/components/CallBoard";
import { getCallData, getOpportunityDetail } from "@/lib/server-data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const data = await getOpportunityDetail(id);
  return {
    title: data?.opportunity.title ?? "Opportunity",
    description: data?.opportunity.detail ?? "An opportunity to help, on the Call board.",
    alternates: { canonical: `/call/${id}` },
  };
}

/** One opportunity: thread, responders, status — and the bridge to a
 *  Council matter when something collective arises (PLAN §4.2). */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, call] = await Promise.all([getOpportunityDetail(id), getCallData()]);
  if (!data) notFound();
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.air,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.air,
  } as React.CSSProperties;
  return (
    <section className="vg-section" style={style}>
      <DirectionHeader
        element="air"
        title="The Call"
        accentLine="Answer it, or raise the next one."
        intro="This opportunity, its thread, and the heroes answering it."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <OpportunityDetailView data={data} />
        <SquadPool pool={call.pool} />
      </div>
    </section>
  );
}
