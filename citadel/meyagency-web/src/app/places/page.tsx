import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import PlacesMap from "@/components/PlacesMap";
import { StatusChip } from "@/components/QuestBits";
import { formatPts } from "@/lib/format";
import { getPlaces } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Places — the quest map",
  description: "Every quest pinned on the map. Worlds are built out of real places heroes can walk to.",
  alternates: { canonical: "/places" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default async function PlacesPage() {
  const places = await getPlaces();

  return (
    <section className={SECTION}>
      <MeyPageHeader
        align="left"
        kicker="🌍 Earth seat — Places"
        title="The world is the board"
        description={
          <p>
            Quest worlds are stitched through real places — harbour steps, lanes, beaches, beacon platforms. Each pin
            is a quest in play (or settled). Walk to the pin; the quest starts there.
          </p>
        }
      />

      <MeyCard className="mt-10">
        {places.length ? (
          <PlacesMap places={places} />
        ) : (
          <p style={{ color: "var(--mey-text-muted)" }}>No pinned quests yet.</p>
        )}
      </MeyCard>

      <div className="mt-8 grid gap-3 md:grid-cols-2">
        {places.map((p) => (
          <MeyCard key={p.questId} interactive>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="m-0" style={{ color: "var(--mey-text)" }}>
                  <StatusChip status={p.status} /> <strong>{p.title}</strong>
                </p>
                <p className="mt-1 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  📍 {p.place} · {p.lat.toFixed(4)}, {p.lng.toFixed(4)} · reward {formatPts(p.rewardPoints)}
                </p>
              </div>
              <Link href="/quests" className="underline underline-offset-4">Run it →</Link>
            </div>
          </MeyCard>
        ))}
      </div>
    </section>
  );
}
