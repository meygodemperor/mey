"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MeyBackgroundStage } from "@meygod/core";
import MeyMandala, { type MandalaSlotId } from "@/components/trials/MeyMandala";
import TrialCarousel from "@/components/trials/TrialCarousel";
import TrialCastCard from "@/components/trials/TrialCastCard";
import TrialGuide from "@/components/trials/TrialGuide";
import TrialDetails from "@/components/trials/TrialDetails";
import TrialHistory from "@/components/trials/TrialHistory";
import { TrialsFooter, TrialsNav } from "@/components/trials/TrialsChrome";
import { SUN, elementMeta } from "@meygod/core/trials";
import { useTrainingLog } from "@/lib/trials/training-log";
import { SLUG_SLOTS, SLOT_SLUGS } from "@meygod/core/trials";

export default function RitePage() {
  const params = useParams<{ rite: string }>();
  const router = useRouter();
  const today = useTrainingLog((s) => s.today);
  const history = useTrainingLog((s) => s.history);

  const slug = typeof params?.rite === "string" ? params.rite : "";
  const slot = SLUG_SLOTS[slug];
  const meta = slot === "sun" ? SUN : slot !== undefined ? elementMeta(slot) : null;

  const onSelect = (id: MandalaSlotId | "sun") => router.push(`/trials/${SLOT_SLUGS[id]}`);

  if (!meta) {
    return (
      <>
        <MeyBackgroundStage />
        <TrialsNav />
        <main className="relative z-10">
          <section className="section pt-28 text-center">
            <h1 className="section-title">Unknown rite</h1>
            <p className="section-subtitle">No such rite walks these halls.</p>
            <Link href="/trials" className="btn-paper">
              ← All trials
            </Link>
          </section>
        </main>
        <TrialsFooter />
      </>
    );
  }

  return (
    <>
      <MeyBackgroundStage />
      <TrialsNav />

      <main className="relative z-10">
        {/* Hero: the seal flexes to the fold so the wheel and the top of the
            score card are already in view on desktop. */}
        <section className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col items-center gap-5 px-6 pb-8 pt-24 sm:pt-28">
          <div className="aspect-square h-[min(42vh,560px)] max-w-full sm:h-[min(50vh,560px)]">
            <MeyMandala entry={today} fluid onSelect={onSelect} />
          </div>
          <div className="w-full max-w-2xl">
            <TrialCarousel value={meta.id} />
          </div>
        </section>

        {/* The direction's page: score card left, details right (stacked on
            mobile — card first, details below). */}
        <section className="section pt-0">
          <div className="mx-auto grid max-w-5xl items-start gap-8 md:grid-cols-2">
            <TrialCastCard meta={meta} />
            <TrialGuide meta={meta} />
          </div>
        </section>

        {/* The fuller read — landing-style sections for this training. */}
        <section className="section pt-0">
          <TrialDetails meta={meta} />
        </section>

        <section className="section pt-0">
          <h2 className="section-title text-center">Previous trials</h2>
          <p className="section-subtitle">Scores sealed. Ranks witnessed.</p>
          <TrialHistory trials={history} />
        </section>
      </main>

      <TrialsFooter />
    </>
  );
}
