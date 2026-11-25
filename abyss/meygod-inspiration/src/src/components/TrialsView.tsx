"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MeyEye } from "@/eye";
import { toEyeMotion, useTheme } from "@/lib/store";
import ThemeStage from "@/components/ThemeStage";
import CustomizeTab from "@/components/CustomizeTab";
import { Navbar, Footer } from "@/components/Chrome";
import MeyMandala from "@/components/MeyMandala";
import CastButton from "@/components/CastButton";
import { sequenceForPage } from "@/lib/spell-registry";
import { TagBox } from "@/components/comic";
import HeroTrainingDialog, { type TrainingEntry } from "@/components/HeroTrainingDialog";
import TrialHistory from "@/components/TrialHistory";
import RiteRecord, { riteBySlot, RitePicker } from "@/components/RiteRecord";
import { entryToCast, useTrainingLog } from "@/lib/trials/log";
import { SLOT_SLUGS, type MandalaSlotId } from "@/lib/trials/mandala-geometry";
import {
  type TrialInputs,
} from "@/lib/trials/scores";

// Static demo values — frontend only, no persist yet.
const DEMO: TrialInputs = { air: 62, water: 74, earth: 55, fire: 81, sky: 1.1, abyss: 1.0 };

export default function TrialsView({ focus = null }: { focus?: MandalaSlotId | "sun" | null }) {
  const [customizing, setCustomizing] = useState(false);
  const [training, setTraining] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const seal = useTrainingLog((s) => s.seal);
  const onEntry = (e: TrainingEntry) => seal(entryToCast(e));
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  const focused = focus != null && focus !== "sun" ? riteBySlot(focus) : null;
  return (
    <>
      <ThemeStage />
      <Navbar />
      <main className="relative z-10">
        <section id="top" className="relative z-10 mx-auto flex h-[100svh] w-full max-w-[1200px] flex-col items-center justify-center px-6 pb-28 pt-6 sm:pb-10 sm:pt-28">
          {/* Viewport fit: mandala flexes into leftover height; wheel +
              seals fixed — all three always on one screen. */}
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            <div className="flex h-full items-center justify-center" style={{ aspectRatio: "1 / 1", maxWidth: "100%" }}>
              <MeyMandala
                values={DEMO}
                size={720}
                spin={false}
                focus={focus === "sun" ? null : focus}
                onSelect={(id) => router.push(id === "sun" ? "/trials" : `/trials/${SLOT_SLUGS[id]}`)}
              />
            </div>
          </div>
          <div className="mb-6 w-full max-w-xl shrink-0">
            <RitePicker focus={focus} />
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-3">
            <CastButton
              sequence={sequenceForPage(pathname)}
              name="Hero Training"
              onClick={() => setTraining(true)}
            />
            {focused?.screenHref && (
              <Link
                href={focused.screenHref}
                aria-label={`${focused.label} screen`}
                title={focused.label}
                className="relative ml-6 inline-flex flex-col items-center gap-1 pb-6 transition-transform hover:-translate-y-0.5"
              >
                <MeyEye
                  variant={focused.variant}
                  size={120}
                  float={false}
                  glow={false}
                  sticker={{ width: 4, edgeWidth: 10 }}
                  motion={eyeMotion}
                  label={focused.label}
                />
                <TagBox color="red" size="lg" tint={focused.brand} className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap">
                  {focused.label}
                </TagBox>
              </Link>
            )}
          </div>
        </section>
        {focused ? (
          <section className="section">
            <RiteRecord
              focus={focused.slot}
              onSeal={() => setTraining(true)}
            />
          </section>
        ) : (
          <section className="section">
            <h2 className="section-title text-center">Previous trials</h2>
            <p className="section-subtitle">Scores sealed. Ranks witnessed. Frontend only — static rows for now.</p>
            <TrialHistory />
            <div className="mt-8 text-center">
              <Link href="/" className="btn-paper">
                ← Back to MeyGOD
              </Link>
            </div>
          </section>
        )}
      </main>
      <Footer onCustomize={() => setCustomizing(true)} />
      {customizing && <CustomizeTab onClose={() => setCustomizing(false)} />}
      <HeroTrainingDialog
        open={training}
        onClose={() => setTraining(false)}
        initialTab={focused?.tab ?? "meditation"}
        onEntry={onEntry}
      />
    </>
  );
}
