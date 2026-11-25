"use client";

import { useEffect, useRef, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import {
  MAX_EXPORT_PIXELS,
  exportSheetsToPdf,
  renderSheetPng,
  type PdfTarget,
} from "./pdf-export";

export interface ExportMenuProps {
  /** Base filename (no extension) for the saved file. */
  filename: string;
  /** Selectors for the element(s) to rasterise for PNG. Every match exports. */
  pngTargets?: string[];
  /**
   * Same-size page runs for the PDF button. Absent (or empty) → no PDF
   * button: the asset has no declared print page size.
   */
  pdfTargets?: PdfTarget[];
}

/** PNG sizes, small → actual. `1` = the sheet's real CSS size (1:1). */
const PNG_SCALES = [0.2, 0.4, 0.6, 0.8, 1] as const;

/**
 * ExportMenu — the shared export control for every generated asset.
 *
 * PDF and PNG both rasterise the live sheets client-side at print density,
 * so the exports match the preview pixel for pixel. `filename` drives every
 * download, `pngTargets`/`pdfTargets` the page runs.
 */
export default function ExportMenu({ filename, pngTargets = [], pdfTargets = [] }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const exportPdf = async () => {
    setOpen(false);
    setBusy("PDF");
    try {
      // Client-side PDF: the live sheets rasterise at print density and stitch
      // into exact-mm pages — the same capture as the PNG path, so the PDF
      // matches the preview pixel for pixel. No server, no print dialog.
      await exportSheetsToPdf({ filename, targets: pdfTargets });
    } catch (error) {
      console.error(error);
      window.alert(
        `PDF export failed.\n\n${error instanceof Error ? error.message : String(error)}\n\n` +
          "You can still print via the browser (Ctrl/Cmd+P) — set Scale to 100% / Actual size.",
      );
    } finally {
      setBusy(null);
    }
  };

  const exportPng = async (scale: number) => {
    setOpen(false);
    setBusy(`${Math.round(scale * 100)}%`);
    const prev = document.title;
    document.title = filename;
    await new Promise((r) => window.setTimeout(r, 50));
    try {
      const nodes = pngTargets.flatMap((sel) =>
        Array.from(document.querySelectorAll<HTMLElement>(sel)),
      );
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const ratio = Math.min(scale, Math.sqrt(MAX_EXPORT_PIXELS / ((node.offsetWidth || 1) * (node.offsetHeight || 1))));
        const dataUrl = await renderSheetPng(node, Math.max(0.05, ratio));
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download =
          nodes.length > 1
            ? `${filename} ${Math.round(scale * 100)}%-${i + 1}.png`
            : `${filename} ${Math.round(scale * 100)}%.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        await new Promise((r) => window.setTimeout(r, 150));
      }
    } finally {
      document.title = prev;
      setBusy(null);
    }
  };

  return (
    <div ref={rootRef} style={{ position: "relative", display: "inline-block" }}>
      <MeyButton
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        disabled={busy !== null}
      >
        {busy ? `Exporting ${busy}…` : "Export ▾"}
      </MeyButton>
      {open && (
        <div
          role="menu"
          style={{
            position: "absolute",
            right: 0,
            bottom: "calc(100% + 6px)",
            zIndex: 50,
            minWidth: 190,
            padding: 6,
            borderRadius: 10,
            background: "#1b1b22",
            border: "1px solid rgba(255,255,255,0.14)",
            boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
          }}
        >
          {pdfTargets.length > 0 && (
            <>
              <button type="button" role="menuitem" className="asset-btn" style={{ width: "100%", justifyContent: "space-between" }} onClick={exportPdf}>
                <span>PDF</span>
                <span style={{ opacity: 0.6 }}>true size</span>
              </button>
              <div style={{ height: 1, margin: "6px 4px", background: "rgba(255,255,255,0.12)" }} />
            </>
          )}
          <p style={{ margin: "2px 8px", fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.55 }}>PNG</p>
          {PNG_SCALES.map((scale) => (
            <button
              key={scale}
              type="button"
              role="menuitem"
              className="asset-btn"
              style={{ width: "100%", justifyContent: "space-between" }}
              onClick={() => exportPng(scale)}
            >
              <span>{Math.round(scale * 100)}%</span>
              <span style={{ opacity: 0.6 }}>{scale === 1 ? "actual" : "image"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
