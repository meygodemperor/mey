/**
 * One journal card — the MeyActionCard in journal dress: framed eye,
 * day kicker, title, edit/delete riding the right. This card's layout
 * IS the kit card's base; the wrapper only adds journal data + dialogs.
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
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { deleteMeyJournalEntry, formatJournalDay, type MeyJournalRow } from "@/lib/enlighten";
import JournalDeleteDialog from "./JournalDeleteDialog";

const CARD_EYE_SIZE = 33;
const CARD_FRAME_WIDTH = viewportForEye(SHARED_VIEW_BOX, CARD_EYE_SIZE);

export default function JournalCard({
  entry,
  selected,
  onSelect,
}: {
  entry: MeyJournalRow;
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
      await deleteMeyJournalEntry(entry.id);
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
        onSelect={onSelect ?? (() => router.push(`/enlighten/${entry.id}`))}
        eye={
          <span style={{ width: CARD_FRAME_WIDTH }} className="block shrink-0">
            <MeyEye element={entry.eye} fluid crop centerPupil label={GATEWAY_TAGS[entry.eye]} />
          </span>
        }
        kicker={formatJournalDay(entry.day)}
        title={entry.title}
        data-journal-card
        data-journal-id={entry.id}
        actions={
          <>
            <MeyActionButton
              element="sun"
              color="water"
              icon="pencil"
              label={`Edit ${entry.title}`}
              href={`/enlighten/${entry.id}/edit`}
              size="sm"
            />
            <MeyActionButton
              element="sun"
              color="cross"
              icon="x"
              label={`Delete ${entry.title}`}
              onClick={() => setConfirming(true)}
              size="sm"
            />
          </>
        }
      />
      <JournalDeleteDialog
        entry={entry}
        open={confirming}
        busy={busy}
        onClose={() => setConfirming(false)}
        onConfirm={() => void remove()}
      />
    </>
  );
}
