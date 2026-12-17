import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import { getRankings } from "@/lib/server-data";
import { myHero } from "@/lib/session";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { Board } from "@/components/Board";

export const metadata: Metadata = {
  title: "Rankings — the board",
  description: "Weekly and all-time rankings, summed live from the Hero Points ledger.",
  alternates: { canonical: "/rankings" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function RankingsPage() {
  const [rankings, me] = await Promise.all([getRankings(), myHero()]);
  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyhero_ledger"]} />
      <MeyPageHeader
        align="left"
        kicker="☁ Sky seat"
        title="Rankings — the public board"
        description={
          <p>
            There are no follower counts on this board. Points are summed in SQL from the
            append-only ledger, so every rank is auditable back to a verified deed.
          </p>
        }
      />
      <div className="mt-10">
        <Board rows={rankings} myHeroId={me?.id ?? null} />
      </div>
      <p className="mx-auto mt-8 max-w-2xl text-center text-xs" style={{ color: "var(--mey-text-muted)" }}>
        Level follows all-time points; streak counts consecutive days with earned points.
        Both derive from the same ledger — change the ledger and the board follows.
      </p>
    </section>
  );
}
