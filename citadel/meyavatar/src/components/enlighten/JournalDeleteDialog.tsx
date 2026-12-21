/**
 * Journal delete confirm — shared by the shelf card and the entry view.
 * Sun MeyDialog: names the entry, warns it's permanent, Delete / Keep.
 */
"use client";

import { MeyActionButton, MeyDialog } from "@meymatrix/ui";
import type { MeyJournalRow } from "@/lib/enlighten";

export default function JournalDeleteDialog({
  entry,
  open,
  busy,
  onClose,
  onConfirm,
}: {
  entry: Pick<MeyJournalRow, "title">;
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <MeyDialog
      element="sun"
      open={open}
      onClose={onClose}
      label={`Delete ${entry.title}`}
      size="sm"
    >
      <div className="grid gap-4">
        <p className="av-h3 m-0">Delete &ldquo;{entry.title}&rdquo;?</p>
        <p className="av-body m-0">This can&rsquo;t be undone.</p>
        <div className="flex flex-wrap gap-3">
          <MeyActionButton
            element="sun"
            color="cross"
            icon="trash"
            label="Delete entry"
            text="Delete"
            onClick={onConfirm}
            disabled={busy}
          />
          <MeyActionButton
            element="sun"
            color="water"
            icon="check"
            label="Keep entry"
            text="Keep"
            onClick={onClose}
            disabled={busy}
          />
        </div>
      </div>
    </MeyDialog>
  );
}
