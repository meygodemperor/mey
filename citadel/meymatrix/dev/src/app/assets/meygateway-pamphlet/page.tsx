"use client";

import { useRef, useState } from "react";
import { MeyTag, elementMeta } from "@meymatrix/ui";
import { MeyPrintFitBadge, usePrintPageFit } from "@meymatrix/ui/print";
import { ENTERPRISES } from "@gateway/lib/enterprises";
import AssetDock from "@/components/assets/AssetDock";
import {
  PamphletAboutPanel,
  PamphletCoverPanel,
  PamphletEnterprisePanel,
} from "@/components/assets/gateway-pamphlet";
import { useDevElement } from "@/components/dev-element";

/**
 * MeyGateway tri-fold pamphlet — Z-fold (accordion), A4 landscape.
 *
 * Imposition: Face A is the outer face, Face B the inner face — mirrored
 * (panel order swapped, content upright), because manual-duplex reloads turn
 * the stack over like a book page and land side 2 left-right swapped. Print
 * side 1, turn the stack over, print side 2 (same as short-edge
 * auto-duplex). Folded, the front is the cover and the back is About;
 * opening the cover reveals 01–03 beside 04–06, in canonical order.
 *
 * Face A (outer):  [inside-4 (10–12) | inside-2 (04–06) | cover]
 * Face B (inner):  [inside-1 (01–03) | inside-3 (07–09) | about]
 *
 * Export via the menu: one two-page A4-landscape PDF, true size.
 */
export default function MeyGatewayPamphletPage() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fit = usePrintPageFit(wrapRef, 297, 210);
  const { element } = useDevElement();
  // B&W proof is the default: the pamphlet prints monochrome, and the export
  // captures the live DOM — so default-on means exports come out B&W too.
  // Toggle off to preview the ambient element voice in full colour.
  const [bw, setBw] = useState(true);

  return (
    <main>
      <AssetDock
        title="MeyGateway · Pamphlet · 2 × A4 landscape"
        filename="MeyGateway - Pamphlet"
        pngTargets={[".gwp-face"]}
        pdfTargets={[{ selector: ".gwp-face", widthMm: 297, heightMm: 210 }]}
        badge={<MeyPrintFitBadge fit={fit} />}
        extra={
          <>
            <MeyTag title="The pamphlet follows meymatrix/dev's variable site element">
              Voice · {elementMeta(element).label}
            </MeyTag>
            <button
              type="button"
              className="asset-btn"
              data-active={bw}
              aria-pressed={bw}
              onClick={() => setBw((v) => !v)}
              title="Black & white proof — check the layout holds with no colour"
            >
              {bw ? "◧ B&W on" : "◨ B&W off"}
            </button>
          </>
        }
        hint="Print: A4 landscape · Margins None · Scale 100% · BG graphics on · manual duplex: turn the stack over like a book page for side 2"
      />

      <div ref={wrapRef} className="gwp-stage">
        <div
          className="asset-sheet gwp-face"
          data-mey-bw={bw ? "true" : undefined}
          role="document"
          aria-label="MeyGateway pamphlet — face A (outer)"
        >
          <div className="asset-sheet__content gwp-face-content">
            <PamphletEnterprisePanel
              enterprises={[ENTERPRISES[9], ENTERPRISES[10], ENTERPRISES[11]]}
              range="10 — 12"
              startSide="left"
            />
            <PamphletEnterprisePanel
              enterprises={[ENTERPRISES[3], ENTERPRISES[4], ENTERPRISES[5]]}
              range="04 — 06"
              startSide="right"
            />
            <PamphletCoverPanel />
            <div className="gwp-ticks" aria-hidden="true">
              <i />
              <i />
              <b />
              <b />
              <span className="gwp-fold gwp-fold--a" aria-hidden="true">
                <svg viewBox="0 0 4 2100" width="100%" height="100%" aria-hidden="true">
                  <line x1="2" y1="0" x2="2" y2="2100" stroke="currentColor" strokeWidth="4" strokeDasharray="15 20" />
                </svg>
              </span>
              <span className="gwp-fold gwp-fold--b" aria-hidden="true">
                <svg viewBox="0 0 4 2100" width="100%" height="100%" aria-hidden="true">
                  <line x1="2" y1="0" x2="2" y2="2100" stroke="currentColor" strokeWidth="4" strokeDasharray="15 20" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        <div
          className="asset-sheet gwp-face"
          data-mey-bw={bw ? "true" : undefined}
          role="document"
          aria-label="MeyGateway pamphlet — face B (inner)"
        >
          <div className="asset-sheet__content gwp-face-content">
            <PamphletEnterprisePanel
              enterprises={[ENTERPRISES[0], ENTERPRISES[1], ENTERPRISES[2]]}
              range="01 — 03"
              startSide="left"
            />
            <PamphletEnterprisePanel
              enterprises={[ENTERPRISES[6], ENTERPRISES[7], ENTERPRISES[8]]}
              range="07 — 09"
              startSide="right"
            />
            <PamphletAboutPanel />
            <div className="gwp-ticks" aria-hidden="true">
              <i />
              <i />
              <b />
              <b />
              <span className="gwp-fold gwp-fold--a" aria-hidden="true">
                <svg viewBox="0 0 4 2100" width="100%" height="100%" aria-hidden="true">
                  <line x1="2" y1="0" x2="2" y2="2100" stroke="currentColor" strokeWidth="4" strokeDasharray="15 20" />
                </svg>
              </span>
              <span className="gwp-fold gwp-fold--b" aria-hidden="true">
                <svg viewBox="0 0 4 2100" width="100%" height="100%" aria-hidden="true">
                  <line x1="2" y1="0" x2="2" y2="2100" stroke="currentColor" strokeWidth="4" strokeDasharray="15 20" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
