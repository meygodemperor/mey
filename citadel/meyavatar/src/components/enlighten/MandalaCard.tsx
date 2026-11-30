/**
 * One mandala card — the type eye and the title. Clicking opens the
 * mandala; delete rides the right as an icon-only action button.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyActionButton, MeyCard, MeyEye } from "@meymatrix/ui";
import { MANDALA_TYPE_EYE, deleteMeyMandala, type MeyMandalaRow } from "@/lib/mandala";
import MandalaDeleteDialog from "./MandalaDeleteDialog";

const CARD_EYE_SIZE = 66;

export default function MandalaCard({ mandala }: { mandala: MeyMandalaRow }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      await deleteMeyMandala(mandala.id);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <>
      <MeyCard
        element="sun"
        interactive
        onClick={() => router.push(`/enlighten/mandala/${mandala.id}`)}
        className="mx-auto w-full max-w-2xl cursor-pointer text-left"
        data-mandala-card
        data-mandala-id={mandala.id}
      >
        <div className="flex min-w-0 max-w-2xl items-center gap-4">
          <MeyEye
            element={MANDALA_TYPE_EYE[mandala.type]}
            size={CARD_EYE_SIZE}
            crop
            className="shrink-0"
          />
          <span className="font-heading block min-w-0 flex-1 truncate text-xl leading-tight font-bold">
            {mandala.title}
          </span>
          <span
            className="flex shrink-0 items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <MeyActionButton
              element="sun"
              color="cross"
              icon="x"
              label={`Delete ${mandala.title}`}
              onClick={() => setConfirming(true)}
              size="sm"
            />
          </span>
        </div>
      </MeyCard>
      <MandalaDeleteDialog
        mandala={mandala}
        open={confirming}
        busy={busy}
        onClose={() => setConfirming(false)}
        onConfirm={() => void remove()}
      />
    </>
  );
}
