"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { exportCoverPdf, type CoverPdfTarget } from "@/components/assets/gateway-cover-v2/pdf";
import {
  FiveRingsCoverBack,
  FiveRingsCoverFront,
  FrPageFace,
  useFiveRingsBook,
  type FrPage,
} from "@/components/assets/five-rings/book";

/**
 * The Book of Five Rings — handmade edition.
 *
 * One A4-landscape cover sheet (front + back outer, cut-and-paste boxes,
 * print single-sided) plus interior sheets at two A5 pages per A4 face.
 * Fronts hold odd folios [1,3]; backs the matching evens [2,4]: print the
 * FRONTS file one-sided, flip the stack along the long (top) edge, print
 * the BACKS file, cut down the middle and bind in folio order. Blank
 * versos sit where a bound book keeps them — title, contents, chapters
 * all open on a recto.
 *
 * Print flow: three buttons rasterise the live sheets at 300 DPI into
 * exact-mm A4 PDFs. There is no `@media print` layout — the preview you
 * see is what the PDFs hold.
 */
export default function FiveRingsPage() {
  const { book, probeRef, verify } = useFiveRingsBook();
  // B&W proof is the default: the book pastes up monochrome. Toggle off to
  // preview the MeyAvatar voice in full colour.
  const [bw, setBw] = useState(true);
  const [busy, setBusy] = useState<"cover" | "fronts" | "backs" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sheets = useMemo(() => {
    if (!book) return null;
    const odds = book.pages.filter((p) => p.folio % 2 === 1);
    const evens = book.pages.filter((p) => p.folio % 2 === 0);
    const chunk = (arr: FrPage[]): FrPage[][] => {
      const out: FrPage[][] = [];
      for (let i = 0; i < arr.length; i += 2) out.push(arr.slice(i, i + 2));
      return out;
    };
    const fronts = chunk(odds);
    const backs = chunk(evens);
    const blanks = book.pages.filter((p) => p.kind === "blank").map((p) => p.folio);
    // Trial set: 3 duplex sheets around the middle chapter opener (Fire).
    const fireOpener = book.toc[3]?.folio ?? 0;
    const center = Math.floor((fireOpener - 1) / 4);
    const start = Math.max(0, Math.min(center - 1, fronts.length - 3));
    const testIdx = [start, start + 1, start + 2].filter((i) => i < fronts.length);
    const testFolios = (pairs: FrPage[][]) =>
      testIdx.flatMap((i) => pairs[i].map((p) => p.folio)).join(", ");
    return { fronts, backs, blanks, testIdx, testFronts: testFolios(fronts), testBacks: testFolios(backs) };
  }, [book]);

  async function download(kind: "cover" | "fronts" | "backs", test = false) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      await document.fonts.ready;
      await new Promise<void>((r) =>
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => r())),
      );
      const base: CoverPdfTarget & { label: string } =
        kind === "cover"
          ? { selector: ".fr-cover-face", widthMm: 297, heightMm: 210, label: "Five Rings - Cover (single-sided)" }
          : kind === "fronts"
            ? { selector: ".fr-front", widthMm: 297, heightMm: 210, label: "Five Rings - Interior FRONTS (odd pages)" }
            : {
                selector: ".fr-back",
                widthMm: 297,
                heightMm: 210,
                label: "Five Rings - Interior BACKS (even pages)",
                // The M2070 feed reverses the stack and mirrors left/right
                // (text stays upright): pre-reverse the sheets and swap each
                // sheet's panels, so every back lands behind its front.
                reverse: true,
                swapSelector: ".fr-face-content",
              };
      const target = test
        ? {
            ...base,
            selector: `${base.selector}--test`,
            label: `Five Rings - TEST ${kind} (3-A4 trial)`,
          }
        : base;
      const { label, ...targetPdf } = target;
      await exportCoverPdf({
        filename: label,
        targets: [targetPdf],
      });
    } catch (err) {
      console.error("Five Rings PDF export failed", err);
      setError("Could not build the print PDF. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main>
      <div className="fr-dock asset-no-print" role="toolbar" aria-label="Five Rings print controls">
        <Link className="asset-btn" href="/assets">
          ← Assets
        </Link>
        <strong>Five Rings · A4 landscape</strong>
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
          onClick={() => void download("cover")}
          disabled={busy !== null || !book}
          aria-busy={busy === "cover"}
          title="Cover sheet: front + back outer, single-sided"
        >
          {busy === "cover" ? "Building…" : "⭳ Cover PDF"}
        </button>
        <button
          type="button"
          className="asset-btn"
          onClick={() => void download("fronts")}
          disabled={busy !== null || !book}
          aria-busy={busy === "fronts"}
          title="Interior fronts: odd folios, print one-sided first"
        >
          {busy === "fronts" ? "Building…" : `⭳ Fronts PDF${sheets ? ` (${sheets.fronts.length} sheets)` : ""}`}
        </button>
        <button
          type="button"
          className="asset-btn"
          onClick={() => void download("backs")}
          disabled={busy !== null || !book}
          aria-busy={busy === "backs"}
          title="Interior backs: even folios, print after flipping the stack"
        >
          {busy === "backs" ? "Building…" : `⭳ Backs PDF${sheets ? ` (${sheets.backs.length} sheets)` : ""}`}
        </button>
        <button
          type="button"
          className="asset-btn"
          onClick={() => void download("fronts", true)}
          disabled={busy !== null || !book}
          title={`Trial fronts: middle 3 duplex sheets (A5 ${sheets ? sheets.testFronts : "…"})`}
        >
          {busy === "fronts" ? "Building…" : "⭳ Test fronts (3)"}
        </button>
        <button
          type="button"
          className="asset-btn"
          onClick={() => void download("backs", true)}
          disabled={busy !== null || !book}
          title={`Trial backs: matching 3 sheets (A5 ${sheets ? sheets.testBacks : "…"})`}
        >
          {busy === "backs" ? "Building…" : "⭳ Test backs (3)"}
        </button>
        {error ? <span role="alert">{error}</span> : null}
        <span className="fr-dock__hint">
          {!book ? (
            "Composing pages — measuring the type…"
          ) : !verify ? (
            <>Verifying every page against its folio…</>
          ) : verify.bad.length > 0 ? (
            <>
              ⚠ Text touches the folio on A5 {verify.bad.join(", ")} — send me these numbers and
              I&apos;ll fix those pages by hand.
            </>
          ) : (
            <>
              ✓ {book.pages.length} A5 pages verified — no text touches a folio{verify.rounds > 1 ? ` (tightened ${verify.rounds - 1}×)` : ""} ·{" "}
              {sheets?.fronts.length} front + {sheets?.backs.length} back sheets · A4 landscape, true
              size, print at 100%.
              {sheets && sheets.blanks.length > 0 && (
                <> Blanks (intentional versos) at A5 {sheets.blanks.join(", ")}.</>
              )}{" "}
              Trial: Test fronts + Test backs = 3 duplex A4 from the book&apos;s middle (A5{" "}
              {sheets?.testFronts} + {sheets?.testBacks}) to prove the flip, cut and order.
              <ol>
                <li>Cover: print single-sided, cut the boxes, paste.</li>
                <li>Fronts: print one-sided. They land blank-side-up — keep the stack exactly as it comes out.</li>
                <li>Slide the stack straight back into the tray — no flipping, no turning — and print backs.</li>
                <li>Cut down the middle, stack by folio, bind.</li>
              </ol>
            </>
          )}
        </span>
      </div>

      <div ref={probeRef} className="fr-probe" lang="en" aria-hidden="true" />

      {book && sheets && (
        <div className="fr-stage">
          <div
            className="asset-sheet fr-face fr-cover-face"
            data-mey-bw={bw ? "true" : undefined}
            role="document"
            aria-label="Five Rings — cover sheet"
          >
            <div className="asset-sheet__content fr-face-content">
              <FiveRingsCoverFront />
              <FiveRingsCoverBack />
            </div>
          </div>

          <div className="fr-section-gap asset-no-print" aria-hidden="true">
            Interior — reading order · each front is followed by its matching back (backs file prints reversed + mirrored for the tray feed)
          </div>
          {sheets.fronts.map((pair, i) => (
            <Fragment key={i}>
              <div className="fr-sheet-cap asset-no-print" aria-hidden="true">
                Front sheet {i + 1} · A5 {pair.map((p) => p.folio).join(" + ")} · odd folios
              </div>
              <div
                className={`asset-sheet fr-face fr-front${sheets.testIdx.includes(i) ? " fr-front--test" : ""}`}
                data-mey-bw={bw ? "true" : undefined}
                role="document"
                aria-label={`Five Rings interior — front sheet ${i + 1}`}
              >
                <div className="asset-sheet__content fr-face-content">
                  {pair.map((page) => (
                    <section key={page.folio} className="fr-panel" aria-label={`Page ${page.folio}`}>
                      <FrPageFace page={page} flows={book.flows} toc={book.toc} />
                    </section>
                  ))}
                </div>
              </div>
              <div className="fr-sheet-cap asset-no-print" aria-hidden="true">
                Back sheet {i + 1} · A5 {sheets.backs[i].map((p) => p.folio).join(" + ")} · reload the
                stack as-is, then print
              </div>
              <div
                className={`asset-sheet fr-face fr-back${sheets.testIdx.includes(i) ? " fr-back--test" : ""}`}
                data-mey-bw={bw ? "true" : undefined}
                role="document"
                aria-label={`Five Rings interior — back sheet ${i + 1}`}
              >
                <div className="asset-sheet__content fr-face-content">
                  {sheets.backs[i].map((page) => (
                    <section key={page.folio} className="fr-panel" aria-label={`Page ${page.folio}`}>
                      <FrPageFace page={page} flows={book.flows} toc={book.toc} />
                    </section>
                  ))}
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      )}
    </main>
  );
}
