"use client";

import { useRef, useState } from "react";
import { MeyPrintFitBadge, usePrintPageFit } from "@meymatrix/ui/print";
import AssetDock from "@/components/assets/AssetDock";
import { MeyGatewayWordmarkSheet } from "@/components/assets/MeyGatewayWordmarkSheet";
import "./wordmark.css";

/**
 * MeyGateway wordmark asset — the real MeyWordmark `way` lockup split across
 * two portrait A4 sheets (landscape stages rotated 90°), with registration
 * marks and a calibration bar. Export via the menu (PDF or PNG, true size).
 */
export default function MeyGatewayWordmarkPage() {
  const [bw, setBw] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fit = usePrintPageFit(wrapRef);

  return (
    <main>
      <AssetDock
        title="MeyGateway wordmark · 2×A4"
        filename="meygateway-wordmark"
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
            title="Black & white — black keylines for cutting/tracing"
          >
            {bw ? "◧ B&W on" : "◨ B&W off"}
          </button>
        }
        hint="Print: A4 · Margins None · Scale 100% · Background graphics on"
      />

      <div ref={wrapRef} role="document" aria-label="MeyGateway wordmark, two sheets">
        <MeyGatewayWordmarkSheet bw={bw} />
      </div>
    </main>
  );
}
