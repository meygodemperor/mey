/**
 * One journal card — living eye, title, date. Clicking opens the entry.
 * Edit and delete ride the right as icon-only action buttons.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MeyActionButton,
  MeyCard,
  MeyEye,
  SHARED_VIEW_BOX,
  viewportForEye,
} from "@meymatrix/ui";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { deleteMeyJournalEntry, formatJournalDay, type MeyJournalRow } from "@/lib/enlighten";
import JournalDeleteDialog from "./JournalDeleteDialog";

const CARD_EYE_SIZE = 33;
const CARD_FRAME_WIDTH = viewportForEye(SHARED_VIEW_BOX, CARD_EYE_SIZE);

export default function JournalCard({ entry }: { entry: MeyJournalRow }) {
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
      <MeyCard
        element="sun"
        interactive
        onClick={() => router.push(`/enlighten/${entry.id}`)}
        className="mx-auto w-full max-w-2xl cursor-pointer px-4 py-3 text-left"
        data-journal-card
        data-journal-id={entry.id}
      >
        <div className="flex min-w-0 max-w-2xl items-center gap-3">
          <span style={{ width: CARD_FRAME_WIDTH }} className="block shrink-0">
            <MeyEye element={entry.eye} fluid crop centerPupil label={GATEWAY_TAGS[entry.eye]} />
          </span>
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="av-kicker-tight m-0">{formatJournalDay(entry.day)}</span>
            <span className="font-heading block truncate text-xl leading-tight font-bold">
              {entry.title}
            </span>
          </span>
          <span
            className="flex shrink-0 items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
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
          </span>
        </div>
      </MeyCard>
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
