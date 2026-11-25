"use client";

import { useEffect, useRef, useState } from "react";
import { exportSheetsToPdf } from "@/components/assets/pdf-export";

/** Which sheets of the pack print, and how many copies of the forms. */
export interface PrintSelection {
  /** Sheets 1–10: the gate, the founder, the twelve, six detail sheets, the fund. */
  main: boolean;
  /** The founding fund record — the donation sheet. */
  record: boolean;
  /** The MeyVanguard Deed of Foundation. */
  deed: boolean;
  /** Copies of the donation sheet. */
  recordCopies: number;
  /** Copies of the deed. */
  deedCopies: number;
}

export const PRINT_DEFAULTS: PrintSelection = {
  main: true,
  record: true,
  deed: true,
  recordCopies: 1,
  deedCopies: 1,
};

/** The main run: gate, founder, the twelve, six detail sheets, the fund. */
const MAIN_SHEETS = 10;
const MAX_COPIES = 20;

/** Sheets the current selection would put on paper. */
export function printSheetCount(selection: PrintSelection): number {
  return (
    (selection.main ? MAIN_SHEETS : 0) +
    (selection.record ? selection.recordCopies : 0) +
    (selection.deed ? selection.deedCopies : 0)
  );
}

function clampCopies(raw: string): number {
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n)) return 1;
  return Math.min(MAX_COPIES, Math.max(1, n));
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="gwf-print__toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="gwf-print__text">
        <span className="gwf-print__label">{label}</span>
        <span className="gwf-print__hint">{hint}</span>
      </span>
    </label>
  );
}

function Copies({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  disabled: boolean;
  onChange: (next: number) => void;
}) {
  return (
    <div className="gwf-print__copies" data-disabled={disabled}>
      <span className="gwf-print__label">{label}</span>
      <span className="gwf-print__stepper">
        <button
          type="button"
          onClick={() => onChange(value - 1)}
          disabled={disabled || value <= 1}
          aria-label={`One fewer ${label}`}
        >
          −
        </button>
        <input
          type="number"
          min={1}
          max={MAX_COPIES}
          value={value}
          disabled={disabled}
          aria-label={label}
          onChange={(event) => onChange(clampCopies(event.target.value))}
        />
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          disabled={disabled || value >= MAX_COPIES}
          aria-label={`One more ${label}`}
        >
          +
        </button>
      </span>
    </div>
  );
}

/**
 * PrintMenu — choose what the pack prints and how many copies of the forms.
 *
 * The selection is live: toggling a sheet adds or removes it from the stage,
 * so the preview, the A4 fit badge, `window.print()` and the PDF export all
 * agree. Nothing in this panel reaches paper — it lives in the screen-only
 * toolbar. `pdfFilename` enables the PDF button: the live sheets export to
 * one multi-page `filename.pdf`, client-side.
 */
export function PrintMenu({
  value,
  onChange,
  pdfFilename,
}: {
  value: PrintSelection;
  onChange: (next: PrintSelection) => void;
  pdfFilename?: string;
}) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sheets = printSheetCount(value);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const set = (patch: Partial<PrintSelection>) => onChange({ ...value, ...patch });

  return (
    <div className="gwf-print" ref={rootRef}>
      <button
        type="button"
        className="asset-btn gwf-print__trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        Print…
      </button>

      {open ? (
        <div className="gwf-print__panel" role="dialog" aria-label="Print selection">
          <p className="gwf-print__title">Sheets to print</p>

          <Toggle
            label="Main pages"
            hint="The gate, the founder, the twelve, six detail sheets, the fund"
            checked={value.main}
            onChange={(main) => set({ main })}
          />

          <Toggle
            label="Donation sheet"
            hint="Founding fund record — name, email, amount, interests"
            checked={value.record}
            onChange={(record) => set({ record })}
          />
          <Copies
            label="Copies"
            value={value.recordCopies}
            disabled={!value.record}
            onChange={(recordCopies) => set({ recordCopies })}
          />

          <Toggle
            label="Deed of foundation"
            hint="MeyVanguard registration — 12 signatures per sheet"
            checked={value.deed}
            onChange={(deed) => set({ deed })}
          />
          <Copies
            label="Copies"
            value={value.deedCopies}
            disabled={!value.deed}
            onChange={(deedCopies) => set({ deedCopies })}
          />

          <div className="gwf-print__foot">
            <span className="gwf-print__count">
              {sheets} {sheets === 1 ? "sheet" : "sheets"} · A4
            </span>
            {pdfFilename ? (
              <button
                type="button"
                className="gwf-print__go"
                disabled={sheets === 0 || exporting}
                onClick={async () => {
                  setExporting(true);
                  try {
                    await exportSheetsToPdf({
                      filename: pdfFilename,
                      targets: [{ selector: ".gwf-sheet", widthMm: 210, heightMm: 297 }],
                    });
                  } catch (error) {
                    console.error(error);
                    window.alert(
                      `PDF export failed.\n\n${error instanceof Error ? error.message : String(error)}`,
                    );
                  } finally {
                    setExporting(false);
                  }
                }}
              >
                {exporting ? "Exporting…" : "Export PDF"}
              </button>
            ) : null}
            <button
              type="button"
              className="gwf-print__go"
              disabled={sheets === 0}
              onClick={() => window.print()}
            >
              Print
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default PrintMenu;
