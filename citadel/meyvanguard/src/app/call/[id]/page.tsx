import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import SquadRoom from "@/components/SquadRoom";
import { getSquadDetail } from "@/lib/server-data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const data = await getSquadDetail(id);
  if (!data) return { title: "Squad not found" };
  return {
    title: data.squad.name,
    description: `${data.squad.name} — ${data.squad.purpose} ${data.squad.members}/${data.squad.targetSize} in, ${data.squad.openSlots} open slots.`,
    alternates: { canonical: `/call/${id}` },
  };
}

/** Squad detail — members, derived open slots, captain controls,
 *  and the member-only realtime thread. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getSquadDetail(id);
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
        accentLine="Squad up with other heroes."
        intro={`${data.squad.name} — ${data.squad.members}/${data.squad.targetSize} in, ${data.squad.openSlots} open slots, captained by ${data.squad.leaderName}.`}
      />
      <div className="mx-auto w-full max-w-4xl">
        <SquadRoom data={data} />
      </div>
    </section>
  );
}
