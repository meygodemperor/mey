/**
 * Mandala upgrade confirm — promotes a sun/lightning axial to the way
 * gateway. Sun MeyDialog: names the mandala, notes the words ride along,
 * Upgrade / Keep.
 */
"use client";

import { MeyActionButton, MeyDialog } from "@meymatrix/ui";
import type { MeyMandalaRow } from "@/lib/mandala";

export default function MandalaUpgradeDialog({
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
      label={`Upgrade ${mandala.title}`}
      size="sm"
    >
      <div className="grid gap-4">
        <p className="av-h3 m-0">Upgrade &ldquo;{mandala.title}&rdquo; to the way?</p>
        <p className="av-body m-0">
          All twelve eyes open — every seated word stays on its eye.
        </p>
        <div className="flex flex-wrap gap-3">
          <MeyActionButton
            element="sun"
            color="water"
            icon="plus"
            label="Upgrade mandala"
            text="Upgrade"
            onClick={onConfirm}
            disabled={busy}
          />
          <MeyActionButton
            element="sun"
            color="sun"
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
