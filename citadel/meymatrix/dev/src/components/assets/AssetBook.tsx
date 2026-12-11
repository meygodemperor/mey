"use client";

import { useRef, type ReactNode } from "react";
import { MeyPrintFitBadge, usePrintPageFit } from "@meymatrix/ui/print";
import AssetDock from "./AssetDock";

export interface AssetBookProps {
  /** Base filename for export (no extension). */
  filename: string;
  /** Screen-only label. */
  label: string;
  /** Screen-only controls (e.g. a print-selection menu) shown in the toolbar. */
  controls?: ReactNode;
  /** The printable sheets, in order. */
  children: ReactNode;
}

/**
 * AssetBook — the multi-sheet sibling of `AssetPage`.
 *
 * Same chrome contract as every other asset (back link, A4-fit badge, export),
 * but for a book: one stage holding many `.asset-sheet` pages, no colour
 * toggle (the pack is natively monochrome), and a fit check across all sheets.
 * PDF stacks every sheet into one multi-page download; PNG exports every sheet.
 */
export function AssetBook({ filename, label, controls, children }: AssetBookProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fit = usePrintPageFit(wrapRef);

  return (
    <main>
      <AssetDock
        title={label}
        filename={filename}
        pngTargets={[".gwf-sheet"]}
        pdfTargets={[{ selector: ".gwf-sheet", widthMm: 210, heightMm: 297 }]}
        badge={<MeyPrintFitBadge fit={fit} />}
        extra={
          <>
            <span className="gwf-mono-badge" title="Native black & white — no colour, no toggle">
              Monochrome
            </span>
            {controls}
          </>
        }
        hint="Print: A4 · Margins None · Scale 100% · Background graphics on"
      />

      <div ref={wrapRef} className="gwf-stage">
        {children}
      </div>
    </main>
  );
}

export default AssetBook;
