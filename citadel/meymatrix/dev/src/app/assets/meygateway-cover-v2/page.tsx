"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MeyPrintFitBadge, usePrintPageFit } from "@meymatrix/ui/print";
import { MeyTag, elementMeta } from "@meymatrix/ui";
import { GwvBackPanel, GwvFrontPanel } from "@/components/assets/gateway-cover-v2";
import { exportCoverPdf } from "@/components/assets/gateway-cover-v2/pdf";
import { useDevElement } from "@/components/dev-element";

/**
 * MeyGateway book-cover v2 — exterior sheet only (front + back outer).
 *
 * One one-sided A4-landscape sheet with two A5 panels, each carrying a 1cm
 * inset solid cut box. Cut out and paste onto the covered A5 book.
 *
 * Print flow: one button downloads a print PDF rasterised from the live
 * sheet at 300 DPI into an exact-mm A4 page. There is no `@media print`
 * layout and no print preview path — the preview you see is pixel-for-pixel
 * what the PDF holds.
 */
export default function MeyGatewayCoverV2Page() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fit = usePrintPageFit(wrapRef, 297, 210);
  const { element } = useDevElement();
  // B&W proof is the default: the cover pastes up monochrome. Toggle off to
  // preview the ambient element voice in full colour.
  const [bw, setBw] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [navHidden, setNavHidden] = useState(false);

  // Nav toggle: the axial nav renders outside this page's tree, so hide it
  // via a root class. The class is cleaned up on unmount.
  useEffect(() => {
    document.documentElement.classList.toggle("gwv-no-nav", navHidden);
    return () => {
      document.documentElement.classList.remove("gwv-no-nav");
    };
  }, [navHidden]);

  async function downloadPdf() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await document.fonts.ready;
      await new Promise((r) => window.requestAnimationFrame(() => requestAnimationFrame(r)));
      await exportCoverPdf({
        filename: "MeyGateway - Book Cover v2",
        targets: [{ selector: ".gwv-face", widthMm: 297, heightMm: 210 }],
      });
    } catch (err) {
      console.error("MeyGateway cover v2 PDF export failed", err);
      setError("Could not build the print PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <div className="gwv-dock asset-no-print" role="toolbar" aria-label="Book cover print controls">
        <Link className="asset-btn" href="/assets">
          ← Assets
        </Link>
        <strong>MeyGateway · Book cover v2 · A4 landscape</strong>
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
          data-active={navHidden}
          aria-pressed={navHidden}
          onClick={() => setNavHidden((v) => !v)}
          title="Hide the axial nav bar (for full-sheet previews and captures)"
        >
          {navHidden ? "◌ Nav hidden" : "◉ Nav visible"}
        </button>
        <button
          type="button"
          className="asset-btn"
          onClick={() => void downloadPdf()}
          disabled={busy}
          aria-busy={busy}
          title="Rasterise the sheet at 300 DPI into an exact-mm A4 PDF"
        >
          {busy ? "Building PDF…" : "⭳ Print PDF"}
        </button>
        {error ? <span role="alert">{error}</span> : null}
        <span className="gwv-dock__hint">
          A4 landscape · one page, true size — open the PDF and print at 100% · cut along the solid boxes
        </span>
      </div>

      <div ref={wrapRef} className="gwv-stage">
        <div
          className="asset-sheet gwv-face"
          data-mey-bw={bw ? "true" : undefined}
          role="document"
          aria-label="MeyGateway book cover v2 — exterior sheet"
        >
          <div className="asset-sheet__content gwv-face-content">
            <GwvFrontPanel />
            <GwvBackPanel />
          </div>
        </div>
      </div>
    </main>
  );
}
