/**
 * Mandala delete confirm — shared by the shelf card and the mandala view.
 * Sun MeyDialog: names the mandala, warns it's permanent, Delete / Keep.
 */
"use client";

import { MeyActionButton, MeyDialog } from "@meymatrix/ui";
import type { MeyMandalaRow } from "@/lib/mandala";

export default function MandalaDeleteDialog({
  mandala,
  open,
  busy,
  onClose,
  onConfirm,
}: {
  mandala: Pick<MeyMandalaRow, "title">;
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
      label={`Delete ${mandala.title}`}
      size="sm"
    >
      <div className="grid gap-4">
        <p className="av-h3 m-0">Delete &ldquo;{mandala.title}&rdquo;?</p>
        <p className="av-body m-0">This can&rsquo;t be undone.</p>
        <div className="flex flex-wrap gap-3">
          <MeyActionButton
            element="sun"
            color="cross"
            icon="trash"
            label="Delete mandala"
            text="Delete"
            onClick={onConfirm}
            disabled={busy}
          />
          <MeyActionButton
            element="sun"
            color="water"
            icon="check"
            label="Keep mandala"
            text="Keep"
            onClick={onClose}
            disabled={busy}
          />
        </div>
      </div>
    </MeyDialog>
  );
}
