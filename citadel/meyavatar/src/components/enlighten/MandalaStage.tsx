/**
 * The mandala shelf — the tab strip, the mandala cards, the New mandala FAB
 * and its dialog. The live mirror paints stored mandalas on first render;
 * the empty invite only shows once the mirror confirms the shelf is really
 * empty.
 */
"use client";

import { useMemo, useState } from "react";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { MeyActionButton, MeyCard, MeyEye, MeyEyeTag, MeyFABSection } from "@meymatrix/ui";
import { meyMandalaStore } from "@/lib/mandala";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import MandalaCard from "./MandalaCard";
import NewMandalaDialog from "./NewMandalaDialog";

export default function MandalaStage() {
  const rows = useMeyStoreRows(meyMandalaStore);
  const [creating, setCreating] = useState(false);

  const mandalas = useMemo(
    () => (rows === null ? null : [...rows].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))),
    [rows],
  );

  return (
    <>
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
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
          {mandalas === null ? (
            <div className="grid gap-4" aria-label="Opening mandalas">
              {[0, 1].map((i) => (
                <MeyCard key={i} element="sun" className="mx-auto w-full max-w-2xl animate-pulse">
                  <div className="grid gap-2 py-2">
                    <div className="h-5 w-2/3 rounded bg-av-ink/10" />
                    <div className="h-4 w-full rounded bg-av-ink/10" />
                  </div>
                </MeyCard>
              ))}
            </div>
          ) : mandalas.length === 0 ? (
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
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {mandalas.map((mandala) => (
                <MandalaCard key={mandala.id} mandala={mandala} />
              ))}
            </div>
          )}
        </div>
      </section>
      <MeyFABSection
        element="sun"
        items={[
          {
            id: "new",
            label: "New mandala",
            icon: "plus",
            color: "water",
            onClick: () => setCreating(true),
          },
        ]}
      />
      <NewMandalaDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
