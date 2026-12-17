import type { Metadata } from "next";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import OpportunityBoard from "@/components/OpportunityBoard";
import { SquadPool } from "@/components/CallBoard";
import { getCallData, getOpportunitiesData } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Call",
  description: "Available opportunities to help others — raise a need, or answer one. No vote required to help.",
  alternates: { canonical: "/call" },
};

/** The call seat (PLAN §7): opportunities to help others that anyone
 *  can act on. A separate system from the Council vote, integrated:
 *  concerns can spin up matters; passed matters spawn execution here. */
export default async function Page() {
  const [data, call] = await Promise.all([getOpportunitiesData(), getCallData()]);
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.air,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.air,
  } as React.CSSProperties;
  return (
    <section className="vg-section" style={style}>
      <DirectionHeader
        element="air"
        title="The Call"
        accentLine="Opportunities to help, open to anyone."
        intro="Someone needs help — there's no voting on it, just helping. Raise a concern here or answer one. When something collective arises from a need, it can become a Council matter; helping on it earns real stake in that vote."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <OpportunityBoard opportunities={data.opportunities} agencies={data.agencies} signedIn={data.signedIn} />
        <SquadPool pool={call.pool} />
        <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Founding seeds: the first opportunities below were posted by the founding crew to show the shape of the board.
        </p>
      </div>
    </section>
  );
}
