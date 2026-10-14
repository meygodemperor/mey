"use client";

import { useEffect, useRef, useState } from "react";
import { MeyButton } from "@meygod/core";
import "./export-menu.css";

export interface ExportMenuProps {
  /** Base filename (no extension) for the saved file. */
  filename: string;
  /** Selectors for the element(s) to rasterise for PNG. Every match exports. */
  pngTargets?: string[];
}

/** PNG sizes, small → actual. `1` = the sheet's real CSS size (1:1). */
const PNG_SCALES = [0.2, 0.4, 0.6, 0.8, 1] as const;

/** Hard ceiling so an "actual size" export can never OOM the browser. */
const MAX_PNG_PIXELS = 20_000_000;

/**
 * Inline overrides applied to the live target around capture so the
 * serialized clone carries them.
 *
 * html-to-image rasterises via SVG-as-`<img>`, where CSS `filter: blur()`
 * does not paint — the fill underneath shows through with hard edges.
 * The fix is not to strip the blur but to rewrite each `blur(Npx)` to a
 * real SVG `feGaussianBlur` (`stdDeviation = N/2`) defined inside the
 * cloned subtree, which *does* rasterise. Masthead `drop-shadow()` still
 * gets dropped (it bakes as a hard offset blob). Masks / blend modes are
 * also neutralised — they do not survive foreignObject.
 */
function applyExportOverrides(root: HTMLElement): () => void {
  const touched: Array<{ el: HTMLElement; prop: string; value: string; priority: string }> = [];
  const setProp = (el: HTMLElement, prop: string, value: string) => {
    touched.push({
      el,
      prop,
      value: el.style.getPropertyValue(prop),
      priority: el.style.getPropertyPriority(prop),
    });
    el.style.setProperty(prop, value, "important");
  };

  // drop-shadow() on the masthead rasterises as a hard offset blob.
  root.querySelectorAll<HTMLElement>(".deed-sigil, .deed-masthead").forEach((el) => {
    setProp(el, "filter", "none");
  });

  // Rewrite every CSS blur() → an in-tree SVG feGaussianBlur.
  const NS = "http://www.w3.org/2000/svg";
  const holder = document.createElementNS(NS, "svg");
  holder.setAttribute("aria-hidden", "true");
  holder.setAttribute("width", "0");
  holder.setAttribute("height", "0");
  holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  const defs = document.createElementNS(NS, "defs");
  holder.appendChild(defs);

  let blurSeq = 0;
  root.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (el.style.getPropertyValue("filter") === "none") return;
    const computed = getComputedStyle(el).filter;
    if (!computed || computed === "none" || !computed.includes("blur(")) return;

    const blurs = Array.from(computed.matchAll(/blur\((\d+(?:\.\d+)?)px\)/g));
    if (blurs.length === 0) return;

    const id = `mey-export-blur-${blurSeq++}`;
    const filterEl = document.createElementNS(NS, "filter");
    filterEl.setAttribute("id", id);
    // Generous region so a 100px blur is not clipped to the border-box.
    filterEl.setAttribute("x", "-100%");
    filterEl.setAttribute("y", "-100%");
    filterEl.setAttribute("width", "300%");
    filterEl.setAttribute("height", "300%");
    filterEl.setAttribute("color-interpolation-filters", "sRGB");

    blurs.forEach((m, i) => {
      const gb = document.createElementNS(NS, "feGaussianBlur");
      gb.setAttribute("stdDeviation", String(parseFloat(m[1]) / 2));
      gb.setAttribute("in", i === 0 ? "SourceGraphic" : `b${i - 1}`);
      if (i < blurs.length - 1) gb.setAttribute("result", `b${i}`);
      filterEl.appendChild(gb);
    });

    defs.appendChild(filterEl);
    setProp(el, "filter", `url(#${id})`);
  });
  root.appendChild(holder);

  root.querySelectorAll<HTMLElement>(".march-lines").forEach((el) => {
    setProp(el, "-webkit-mask-image", "none");
    setProp(el, "mask-image", "none");
  });
  root.querySelectorAll<HTMLElement>(".grain--poster").forEach((el) => {
    setProp(el, "mix-blend-mode", "normal");
  });

  return () => {
    touched.forEach(({ el, prop, value, priority }) => {
      if (value) el.style.setProperty(prop, value, priority);
      else el.style.removeProperty(prop);
    });
    holder.remove();
  };
}

/**
 * ExportMenu — the shared export control for every generated asset.
 *
 * PDF goes through the browser's print pipeline (vector, exact, fast).
 * PNG is rasterised client-side at a chosen scale, small → actual size, so a
 * 600x900mm sheet is never flattened at full tilt. `filename` drives both, so
 * each project saves under its own name.
 */
export default function ExportMenu({ filename, pngTargets = [] }: ExportMenuProps) {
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

  const exportPdf = () => {
    setOpen(false);
    const prev = document.title;
    document.title = filename;
    window.setTimeout(() => {
      window.print();
      document.title = prev;
    }, 60);
  };

  const exportPng = async (scale: number) => {
    setOpen(false);
    setBusy(`${Math.round(scale * 100)}%`);
    const prev = document.title;
    document.title = filename;
    // let the "Exporting…" state paint before the heavy work starts
    await new Promise((r) => window.setTimeout(r, 50));
    try {
      const { toPng } = await import("html-to-image");
      const nodes = pngTargets.flatMap((sel) =>
        Array.from(document.querySelectorAll<HTMLElement>(sel))
      );
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const w = node.offsetWidth || 1;
        const h = node.offsetHeight || 1;
        // Clamp so the raster never exceeds the pixel ceiling.
        const ratio = Math.min(scale, Math.sqrt(MAX_PNG_PIXELS / (w * h)));
        const restore = applyExportOverrides(node);
        let dataUrl: string;
        try {
          // Two frames so the browser commits the overrides to computed
          // style before html-to-image snapshots them into the clone.
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r))
          );
          dataUrl = await toPng(node, {
            pixelRatio: Math.max(0.05, ratio),
            cacheBust: true,
            backgroundColor: "#140309",
            // Neutralise any on-screen fit transform so the clone renders 1:1.
            style: { transform: "none", transformOrigin: "top left" },
          });
        } finally {
          restore();
        }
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
    <div className="export-menu" ref={rootRef}>
      <MeyButton
        brand="vanguard"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        disabled={busy !== null}
      >
        {busy ? `Exporting ${busy}…` : "Export"}
        <span className="export-menu-caret" aria-hidden="true">
          ▾
        </span>
      </MeyButton>
      {open && (
        <div className="export-menu-list" role="menu">
          <button type="button" role="menuitem" className="export-menu-item" onClick={exportPdf}>
            <span>PDF</span>
            <span className="export-menu-hint">print / save as PDF</span>
          </button>
          <div className="export-menu-divider" />
          <p className="export-menu-label">PNG</p>
          {PNG_SCALES.map((scale) => (
            <button
              key={scale}
              type="button"
              role="menuitem"
              className="export-menu-item"
              onClick={() => exportPng(scale)}
            >
              <span>{Math.round(scale * 100)}%</span>
              <span className="export-menu-hint">{scale === 1 ? "actual size" : "image"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
