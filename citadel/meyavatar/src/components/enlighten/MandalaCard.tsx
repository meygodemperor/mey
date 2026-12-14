/**
 * One mandala card — the same MeyActionCard as the journal's, with the
 * type eye in the standard framed slot and no kicker. One card design
 * everywhere; unworn slots are simply omitted.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MeyActionButton,
  MeyActionCard,
  MeyEye,
  SHARED_VIEW_BOX,
  viewportForEye,
} from "@meymatrix/ui";
import { MANDALA_TYPE_EYE, deleteMeyMandala, type MeyMandalaRow } from "@/lib/mandala";
import MandalaDeleteDialog from "./MandalaDeleteDialog";

const CARD_EYE_SIZE = 33;
const CARD_FRAME_WIDTH = viewportForEye(SHARED_VIEW_BOX, CARD_EYE_SIZE);

export default function MandalaCard({
  mandala,
  selected,
  onSelect,
}: {
  mandala: MeyMandalaRow;
  selected?: boolean;
  onSelect?: () => void;
}) {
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
      <MeyActionCard
        element="sun"
        selected={selected}
        onSelect={onSelect ?? (() => router.push(`/enlighten/mandala/${mandala.id}`))}
        eye={
          <span style={{ width: CARD_FRAME_WIDTH }} className="block shrink-0">
            <MeyEye element={MANDALA_TYPE_EYE[mandala.type]} fluid crop label={mandala.type} />
          </span>
        }
        title={mandala.title}
        data-mandala-card
        data-mandala-id={mandala.id}
        actions={
          <MeyActionButton
            element="sun"
            color="cross"
            icon="x"
            label={`Delete ${mandala.title}`}
            onClick={() => setConfirming(true)}
            size="sm"
          />
        }
      />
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
