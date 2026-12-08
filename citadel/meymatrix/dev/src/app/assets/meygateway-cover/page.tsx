"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MeyPrintFitBadge, usePrintPageFit } from "@meymatrix/ui/print";
import { MeyTag, elementMeta } from "@meymatrix/ui";
import {
  COVER_ENTERPRISES,
  CoverBackPanel,
  CoverEnterprisesPanel,
  CoverFrontPanel,
} from "@/components/assets/gateway-cover";
import { useDevElement } from "@/components/dev-element";

/**
 * Print snapshots come from html-to-image, which clones the DOM but does not
 * carry stylesheet CSS onto SVG internals — the eyes lose the B&W re-ink
 * (colored emblems come through) and the billion `<text>` loses its 165px
 * Oswald sizing (SVG default size — tiny). The live DOM already holds the
 * right computed values, so temporarily inline them as important
 * declarations on every SVG descendant before capture. In B&W mode, also
 * pin the eye outlines directly to the monochrome presentation from
 * assets/sheet.css. Restore the original inline styles after capture.
 */
const SVG_PRESENTATION_PROPS = [
  "color",
  "display",
  "visibility",
  "opacity",
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "paint-order",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "letter-spacing",
  "text-anchor",
  "text-rendering",
  "shape-rendering",
  "dominant-baseline",
  "alignment-baseline",
] as const;

/** Rasterize one SVG using its live computed style, before the outer sheet is
 * cloned. This avoids html-to-image's foreignObject path for SVG paint. */
async function rasterizeSvg(
  source: SVGSVGElement,
  bw: boolean,
  fontCss: string,
  pixelRatio: number,
): Promise<string> {
  const rect = source.getBoundingClientRect();
  const width = Math.max(1, Math.ceil(rect.width * pixelRatio));
  const height = Math.max(1, Math.ceil(rect.height * pixelRatio));
  const clone = source.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));

  const copyPaint = (from: SVGElement, to: SVGElement) => {
    const computed = getComputedStyle(from);
    for (const prop of SVG_PRESENTATION_PROPS) {
      const value = computed.getPropertyValue(prop);
      if (value) to.style.setProperty(prop, value, "important");
    }
  };
  copyPaint(source, clone);
  const sourceNodes = Array.from(source.querySelectorAll<SVGElement>("*"));
  const cloneNodes = Array.from(clone.querySelectorAll<SVGElement>("*"));
  for (let index = 0; index < sourceNodes.length; index += 1) {
    const from = sourceNodes[index];
    const to = cloneNodes[index];
    if (from && to) copyPaint(from, to);
  }

  if (bw && source.closest(".mey-eye")) {
    const force = (node: SVGElement, values: Record<string, string>) => {
      for (const [property, value] of Object.entries(values)) {
        node.style.setProperty(property, value, "important");
      }
    };
    for (const shape of Array.from(clone.querySelectorAll<SVGElement>("#shape, .mey-eye-part"))) {
      force(shape, {
        fill: "#ffffff",
        stroke: "#111111",
        "stroke-width": "7",
        "paint-order": "stroke",
      });
    }
    const eye = clone.querySelector<SVGElement>("#eye");
    if (eye) {
      force(eye, {
        fill: "#ffffff",
        stroke: "#111111",
        "stroke-width": "5",
        "paint-order": "stroke",
      });
    }
    const pupil = clone.querySelector<SVGElement>("#pupil");
    if (pupil) {
      force(pupil, { fill: "#111111", stroke: "#111111", "stroke-width": "3" });
    }
  }

  if (fontCss) {
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = fontCss;
    clone.insertBefore(style, clone.firstChild);
  }

  const serialized = new XMLSerializer().serializeToString(clone);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create the SVG snapshot canvas.");
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/png");
}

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
 * Self-contained print flow: capture the live sheets as 300-DPI PNGs, then
 * send those exact snapshots to the browser print dialog. The print media
 * never lays out MeyGateway again; it only places the snapshots at A4 size.
 */
export default function MeyGatewayCoverPage() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fit = usePrintPageFit(wrapRef, 297, 210);
  const { element } = useDevElement();
  // B&W proof is the default: the cover pastes up monochrome. Toggle off to
  // preview the ambient element voice in full colour.
  const [bw, setBw] = useState(true);
  const [printSnapshots, setPrintSnapshots] = useState<string[] | null>(null);
  const [isPreparingPrint, setIsPreparingPrint] = useState(true);
  const [printError, setPrintError] = useState<string | null>(null);
  const [captureAttempt, setCaptureAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const captureSheets = async () => {
      const sheets = wrapRef.current?.querySelectorAll<HTMLElement>(".gwc-face");
      if (!sheets?.length) return;

      setIsPreparingPrint(true);
      setPrintSnapshots(null);
      setPrintError(null);
      try {
        await document.fonts.ready;
        await new Promise<void>((resolve) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())),
        );
        const { getFontEmbedCSS, toPng } = await import("html-to-image");
        const snapshots: string[] = [];
        const stage = wrapRef.current;
        const captureHost = document.createElement("div");
        captureHost.className = "gwc-stage";
        Object.assign(captureHost.style, {
          position: "fixed",
          left: "-100000px",
          top: "0",
          width: "297mm",
          padding: "0",
          gap: "0",
          pointerEvents: "none",
          zIndex: "-1",
        });
        if (!stage?.parentElement) throw new Error("Could not find the live sheet container.");
        stage.parentElement.append(captureHost);
        try {
          for (const sheet of Array.from(sheets)) {
            const clone = sheet.cloneNode(true) as HTMLElement;
            const sourceSvgs = Array.from(sheet.querySelectorAll<SVGSVGElement>("svg"));
            const cloneSvgs = Array.from(clone.querySelectorAll<SVGSVGElement>("svg"));
            const fontCss = await getFontEmbedCSS(sheet).catch(() => "");
            const pixelRatio = 300 / 96;

            for (let index = 0; index < sourceSvgs.length; index += 1) {
              const sourceSvg = sourceSvgs[index];
              const cloneSvg = cloneSvgs[index];
              if (!sourceSvg || !cloneSvg) continue;

              const rect = sourceSvg.getBoundingClientRect();
              const image = document.createElement("img");
              image.src = await rasterizeSvg(
                sourceSvg,
                bw,
                sourceSvg.closest(".gwc-billion") ? fontCss : "",
                pixelRatio,
              );
              image.alt = "";
              image.style.display = getComputedStyle(sourceSvg).display;
              image.style.width = `${rect.width}px`;
              image.style.height = `${rect.height}px`;
              image.style.objectFit = "fill";
              image.style.verticalAlign = getComputedStyle(sourceSvg).verticalAlign;
              cloneSvg.replaceWith(image);
            }

            captureHost.append(clone);
            const cloneImages = Array.from(clone.querySelectorAll<HTMLImageElement>("img"));
            await Promise.all(cloneImages.map((image) => image.decode()));
            const snapshot = await toPng(clone, {
              pixelRatio: 300 / 96,
              backgroundColor: "#ffffff",
            });
            snapshots.push(snapshot);
            clone.remove();
          }
          if (!cancelled) setPrintSnapshots(snapshots);
        } finally {
          captureHost.remove();
        }
      } catch (error) {
        console.error("MeyGateway cover print snapshot failed", error);
        if (!cancelled) setPrintError("Could not prepare the print snapshots. Please try again.");
      } finally {
        if (!cancelled) setIsPreparingPrint(false);
      }
    };

    void captureSheets();
    return () => {
      cancelled = true;
    };
  }, [bw, captureAttempt, element]);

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
          disabled={isPreparingPrint}
          aria-busy={isPreparingPrint}
          title="Print the prepared snapshots of the visible sheets"
        >
          {isPreparingPrint ? "Preparing…" : "⎙ Print"}
        </button>
        {printError ? (
          <>
            <span role="alert">{printError}</span>
            <button type="button" className="asset-btn" onClick={() => setCaptureAttempt((v) => v + 1)}>
              Retry capture
            </button>
          </>
        ) : null}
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
            />
          </div>
        </div>
      </div>

      <div className="gwc-print-snapshots" aria-hidden="true">
        {(printSnapshots ?? []).map((snapshot, index) => (
          <div className="gwc-print-page" key={index}>
            <img src={snapshot} alt="" />
          </div>
        ))}
      </div>
    </main>
  );
}
