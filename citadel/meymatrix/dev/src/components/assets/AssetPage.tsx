"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrintPageFit } from "@meymatrix/ui/print";
import AssetDock from "./AssetDock";

export interface AssetPageProps {
  /** Base filename for export (no extension). */
  filename: string;
  /** Screen-only label + sheet aria-label. */
  label: string;
  /** Sheet content. */
  children: ReactNode;
  /** Extra sheet class (per-asset styling hook). */
  sheetClassName?: string;
  /** Screen-only floating controls (e.g. a ticket cult selector). */
  controls?: ReactNode;
  /** Controlled black-and-white (marker) mode. Omit for internal state. */
  bw?: boolean;
  /** Called when the B&W toggle changes (controlled mode / bulk print). */
  onBwChange?: (bw: boolean) => void;
}

/**
 * AssetPage — the shared chrome for one generated asset: a screen-only
 * toolbar (back link, A4-fit indicator, black-and-white toggle, export) around
 * the printable `.asset-sheet`. The B&W toggle flips the sheet into marker
 * mode, where `.colorable` regions print white with a black keyline.
 *
 * Page-fit uses the shared `usePrintPageFit` checker (default for every
 * print asset): green when the sheet fits one A4 page, red with the overflow
 * in mm when it would spill to page two.
 */
export function AssetPage({ filename, label, children, sheetClassName, controls, bw: bwProp, onBwChange }: AssetPageProps) {
  const [bwInner, setBwInner] = useState(false);
  const bw = bwProp ?? bwInner;
  const setBw = (v: boolean) => {
    if (bwProp === undefined) setBwInner(v);
    onBwChange?.(v);
  };
  const [overflowMm, setOverflowMm] = useState<number | null>(null);
  const pageRef = useRef<HTMLElement>(null);
  const fit = usePrintPageFit(pageRef);

  useEffect(() => {
    setOverflowMm(fit.measured ? fit.worstMm : null);
  }, [fit.measured, fit.worstMm]);

  const fits = overflowMm !== null && overflowMm === 0;

  return (
    <main ref={pageRef}>
      <AssetDock
        title={label}
        filename={filename}
        pngTargets={[".asset-sheet"]}
        pdfTargets={[{ selector: ".asset-sheet", widthMm: 210, heightMm: 297 }]}
        badge={
          <span
            className="asset-fit"
            data-fit={overflowMm === null ? "unknown" : fits ? "true" : "false"}
            aria-live="polite"
            title="Does the sheet fit one A4 page (210 × 297mm)?"
          >
            {overflowMm === null
              ? "A4 · measuring…"
              : fits
                ? "A4 ✓ fits"
                : `A4 ⚠ +${overflowMm.toFixed(1)}mm`}
          </span>
        }
        extra={
          <>
            <button
              type="button"
              className="asset-btn"
              data-active={bw}
              aria-pressed={bw}
              onClick={() => setBw(!bw)}
              title="Black & white — leaves colour-in boxes white"
            >
              {bw ? "◧ B&W on" : "◨ B&W off"}
            </button>
            {controls}
          </>
        }
      />

      <div className="asset-stage">
        <div
          className={["asset-sheet", sheetClassName].filter(Boolean).join(" ")}
          data-mey-bw={bw ? "true" : undefined}
          role="document"
          aria-label={label}
        >
          <div className="asset-sheet__content">{children}</div>
        </div>
      </div>
    </main>
  );
}
