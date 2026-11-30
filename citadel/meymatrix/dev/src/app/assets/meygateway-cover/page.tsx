"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { MeyPrintFitBadge, usePrintPageFit } from "@meymatrix/ui/print";
import { MeyTag, elementMeta } from "@meymatrix/ui";
import {
  COVER_ENTERPRISES,
  CoverBackPanel,
  CoverEnterprisesPanel,
  CoverFrontPanel,
} from "@/components/assets/gateway-cover";
import { DevElementProvider, useDevElement } from "@/components/dev-element";

/**
 * MeyGateway book-cover paste-ups — two one-sided A4-landscape sheets, each
 * with two A5 panels carrying a 1cm-inset solid cut box.
 *
 * No duplex, no imposition mirroring: every panel is cut out along its box
 * and pasted onto the covered A5 book.
 *
 * Sheet A (outsides):  [front outer | back outer]
 * Sheet B (insides):   [the twelve 01–06 | the twelve 07–12]
 *
 * Self-contained print flow: the dock below is screen-only (a Print button
 * calling the browser dialog — print or save-as-PDF at A4 landscape,
 * Margins None, Scale 100%, background graphics on). It deliberately avoids
 * the shared AssetDock: the asset export chain is down (missing modules),
 * and the cover must print regardless.
 */
export default function MeyGatewayCoverPage() {
  return (
    <DevElementProvider>
      <MeyGatewayCoverBody />
    </DevElementProvider>
  );
}

function MeyGatewayCoverBody() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fit = usePrintPageFit(wrapRef, 297, 210);
  const { element } = useDevElement();
  // B&W proof is the default: the cover pastes up monochrome. Toggle off to
  // preview the ambient element voice in full colour.
  const [bw, setBw] = useState(true);

  return (
    <main>
      <div className="gwc-dock asset-no-print" role="toolbar" aria-label="Book cover print controls">
        <Link className="asset-btn" href="/assets">
          ← Assets
        </Link>
        <strong>MeyGateway · Book cover · 2 × A4 landscape</strong>
        <MeyPrintFitBadge fit={fit} />
        <MeyTag title="The cover follows meymatrix/dev's variable site element">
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
        <button
          type="button"
          className="asset-btn"
          onClick={() => window.print()}
          title="Open the print dialog"
        >
          ⎙ Print
        </button>
        <span className="gwc-dock__hint">
          A4 landscape · Margins None · Scale 100% · BG graphics on · one-sided — cut along the solid boxes
        </span>
      </div>

      <div ref={wrapRef} className="gwc-stage">
        <div
          className="asset-sheet gwc-face"
          data-mey-bw={bw ? "true" : undefined}
          role="document"
          aria-label="MeyGateway book cover — sheet A (outsides)"
        >
          <div className="asset-sheet__content gwc-face-content">
            <CoverFrontPanel />
            <CoverBackPanel />
          </div>
        </div>

        <div
          className="asset-sheet gwc-face"
          data-mey-bw={bw ? "true" : undefined}
          role="document"
          aria-label="MeyGateway book cover — sheet B (insides)"
        >
          <div className="asset-sheet__content gwc-face-content">
            <CoverEnterprisesPanel
              enterprises={[
                COVER_ENTERPRISES[0],
                COVER_ENTERPRISES[1],
                COVER_ENTERPRISES[2],
                COVER_ENTERPRISES[3],
                COVER_ENTERPRISES[4],
                COVER_ENTERPRISES[5],
              ]}
              range="01 — 06"
              startSide="left"
            />
            <CoverEnterprisesPanel
              enterprises={[
                COVER_ENTERPRISES[6],
                COVER_ENTERPRISES[7],
                COVER_ENTERPRISES[8],
                COVER_ENTERPRISES[9],
                COVER_ENTERPRISES[10],
                COVER_ENTERPRISES[11],
              ]}
              range="07 — 12"
              startSide="right"
            />
          </div>
        </div>
      </div>
    </main>
  );
}
