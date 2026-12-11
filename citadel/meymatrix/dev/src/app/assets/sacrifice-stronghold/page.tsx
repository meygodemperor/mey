"use client";

import { useRef, useState } from "react";
import { MeyPrintFitBadge, usePrintPageFit } from "@meymatrix/ui/print";
import AssetDock from "@/components/assets/AssetDock";
import { MeySacrificeStrongholdSheet } from "@/components/assets/sacrifice-stronghold/MeySacrificeStrongholdSheet";
import "./stronghold.css";

/**
 * Sacrifice Stronghold asset — the 42x48cm B/W paste-up board: Sun over
 * 1 Nagenoeg plus the 11 closest churches, each an outline emblem with a name
 * tag above a stem to its true dot. Tiled 3x2 across A4 with registration.
 * Export via the menu (PDF or PNG, true size).
 */
export default function SacrificeStrongholdPage() {
  const [bw, setBw] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fit = usePrintPageFit(wrapRef);

  return (
    <main>
      <AssetDock
        title="Sacrifice Stronghold · 42x48 · preview + 6×A4"
        filename="sacrifice-stronghold"
        pngTargets={[".mey-print-sheet"]}
        pdfTargets={[{ selector: ".mey-print-sheet", widthMm: 210, heightMm: 297 }]}
        badge={<MeyPrintFitBadge fit={fit} />}
        extra={
          <button
            type="button"
            className="asset-btn"
            data-active={bw}
            aria-pressed={bw}
            onClick={() => setBw((v) => !v)}
            title="Black & white — outline emblems for coloring-in"
          >
            {bw ? "◧ B&W on" : "◨ B&W off"}
          </button>
        }
        hint="Print: A4 · Margins None · Scale 100% · Background graphics on"
      />

      <div ref={wrapRef} role="document" aria-label="Sacrifice Stronghold board, six sheets">
        <MeySacrificeStrongholdSheet bw={bw} />
      </div>
    </main>
  );
}
