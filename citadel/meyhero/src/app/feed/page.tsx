import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import { getDeeds } from "@/lib/server-data";
import { myHero } from "@/lib/session";
import { FeedGrid } from "@/components/FeedGrid";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Feed — all deeds",
  description: "Every logged deed, ranked by neighbour attestation. Verified deeds glow gold.",
  alternates: { canonical: "/feed" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function FeedPage() {
  const [deeds, me] = await Promise.all([getDeeds({ limit: 60 }), myHero()]);
  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyhero_deeds", "meyhero_attestations"]} />
      <MeyPageHeader
        align="left"
        kicker="💧 Water seat"
        title="The deed feed"
        description={
          <p>
            Browsing is public; attesting needs a seat. At quorum a deed verifies and its
            points mint into the ledger — that is the whole trust machinery, in the open.
          </p>
        }
      />
      <div className="mt-10">
        <FeedGrid deeds={deeds} signedIn={Boolean(me)} myHeroId={me?.id ?? null} />
      </div>
    </section>
  );
}
