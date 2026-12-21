/**
 * The mandala shelf — master-detail at full screen width: the card
 * list left, the most recently updated mandala open on the right at
 * desktop width (auto-selected); on mobile the list alone until a tap
 * routes to the mandala page. The live mirror paints stored mandalas
 * on first render; the empty invite only shows once the mirror
 * confirms the shelf is really empty.
 */
"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { MeyActionButton, MeyCard, MeyEye, MeyEyeTag, MeyMasterDetailLayout } from "@meymatrix/ui";
import NavToolbarActions from "@/lib/nav-toolbar";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import MandalaCardList, { useSortedMandalas } from "./MandalaCardList";
import MandalaDetailStage from "./MandalaDetailStage";
import NewMandalaDialog from "./NewMandalaDialog";

const HEIGHT_STYLE = {
  ["--mey-master-detail-height"]: "calc(100dvh - var(--mey-wallpaper-inset, 0px))",
  ["--mey-master-detail-pad-top"]: "8.75rem",
  ["--mey-master-detail-max"]: "77.5rem",
} as CSSProperties;

export default function MandalaStage() {
  const router = useRouter();
  const mandalas = useSortedMandalas();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <section className="av-section-tight" style={{ paddingTop: 0, paddingBottom: 0 }}>
        <div className="av-container relative z-20">
          <SeatSlugHeader
            title="Mandala"
            centerHref="/enlighten"
            eyes={[
              { element: "sky", label: "Enlighten", href: "/enlighten" },
              { element: "sky", label: "Mandala", href: "/enlighten/mandala" },
            ]}
            prev={{ label: "Journal", href: "/enlighten/journal" }}
            next={{ label: "Journal", href: "/enlighten/journal" }}
          />
        </div>
        {mandalas === null ? (
          <div className="av-container mt-6">
            <div className="grid gap-4" aria-label="Opening mandalas">
              {[0, 1].map((i) => (
                <MeyCard key={i} element="sun" className="w-full animate-pulse">
                  <div className="grid gap-2 py-2">
                    <div className="h-5 w-2/3 rounded bg-av-ink/10" />
                    <div className="h-4 w-full rounded bg-av-ink/10" />
                  </div>
                </MeyCard>
              ))}
            </div>
          </div>
        ) : mandalas.length === 0 ? (
          <div className="av-container mt-6">
            <div className="flex justify-center py-12">
              <MeyCard element="sun" className="mx-auto w-full max-w-md text-center">
                <div className="grid justify-items-center gap-6 py-4">
                  <MeyEye
                    element="sky"
                    size={111}
                    crop
                    label="Sky watchful eye"
                    bottomTag={
                      <MeyEyeTag element="sun" size="lg" variant="solid">
                        Mandala
                      </MeyEyeTag>
                    }
                  />
                  <div className="grid justify-items-center gap-1.5">
                    <p className="m-0 font-heading text-2xl leading-tight font-bold tracking-[0.02em] uppercase">
                      No mandalas yet
                    </p>
                    <p className="av-body m-0 max-w-[38ch] text-balance">
                      Tap + New mandala below to seat your first one.
                    </p>
                    <MeyActionButton
                      element="sun"
                      color="water"
                      icon="plus"
                      label="New mandala"
                      text="New mandala"
                      onClick={() => setCreating(true)}
                      size="lg"
                      className="mt-3"
                    />
                  </div>
                </div>
              </MeyCard>
            </div>
          </div>
        ) : (
          <div className="mt-6 px-[clamp(1.15rem,4vw,3rem)] md:-mt-[116px]">
            <MeyMasterDetailLayout
              style={HEIGHT_STYLE}
              detailScroll={false}
              listLabel="Mandalas"
              detailLabel="Mandala"
              list={
                <MandalaCardList
                  selectedId={mandalas[0].id}
                  onSelect={(id) => router.replace(`/enlighten/mandala/${id}`)}
                />
              }
              detail={<MandalaDetailStage id={mandalas[0].id} embedded />}
            />
          </div>
        )}
      </section>
      {/* New mandala rides the V2 toolbar (the FAB rail is deprecated):
          left on desktop, right on mobile — same as journal's New entry. */}
      <NavToolbarActions side="left" invertMobile>
        <MeyActionButton element="sun" color="water" icon="plus" label="New mandala" text="New mandala" size="sm" onClick={() => setCreating(true)} />
      </NavToolbarActions>
      <NewMandalaDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
