/**
 * MeyGateway book-cover v2 export — self-contained, no shared asset chain.
 *
 * One button, one artifact: rasterise the live sheet with modern-screenshot
 * at 300 DPI and stitch it into a PDF page at the sheet's exact mm size.
 * What you see in the preview is what prints — the browser's print engine
 * never re-lays the page, so print-preview reflow bugs are structurally
 * impossible.
 *
 * Two pre-capture overrides (ported from the shared asset pipeline, which
 * documents the same failure modes):
 * - `applyExportOverrides`: html-to-image-family rasterisers paint via SVG
 *   foreignObject, where CSS `filter: blur()` does not paint. Rewrite blurs
 *   to real `feGaussianBlur` filters defined in the live subtree.
 * - `applyBwOverrides`: the capturer deep-clones SVG subtrees without
 *   carrying stylesheet CSS onto their internals — eyes would export in
 *   full colour and the billion would lose its size. Inline the flattened
 *   B&W presentation on the live SVG nodes around capture (reverted after),
 *   mirroring sheet.css. The billion carries presentation attributes
 *   directly, so it survives any clone path.
 */

export interface CoverPdfTarget {
  /** Selector for the page node, e.g. `.gwv-face`. Every match exports. */
  selector: string;
  /** Exact PDF page width, mm. Must match the sheet's CSS width. */
  widthMm: number;
  /** Exact PDF page height, mm. Must match the sheet's CSS height. */
  heightMm: number;
  /** Emit the matched pages last-to-first. For manual-duplex feeds that
   * reverse the stack (face-down output reloaded as-is). */
  reverse?: boolean;
  /** Flex-row selector whose children lay right-to-left during capture.
   * For feeds that mirror left/right with text upright (e.g. the M2070
   * tray reload). Panel positions swap; content inside is untouched. */
  swapSelector?: string;
}

/** Print raster density — 300 DPI ≈ 11.81 px per mm. */
export const COVER_PRINT_DPI = 300;

/** Hard ceiling so a print-DPI render can never OOM the browser. */
const COVER_MAX_EXPORT_PIXELS = 20_000_000;

/** Pixel ratio for a node at the given scale, clamped to the export ceiling. */
function fitPixelRatio(node: HTMLElement, scale: number): number {
  const w = node.offsetWidth || 1;
  const h = node.offsetHeight || 1;
  return Math.max(0.05, Math.min(scale, Math.sqrt(COVER_MAX_EXPORT_PIXELS / (w * h))));
}

/** Rewrite blur() filters to real SVG filters so the rasteriser paints them. */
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

    const id = `gwv-export-blur-${blurSeq++}`;
    const filterEl = document.createElementNS(NS, "filter");
    filterEl.setAttribute("id", id);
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

  return () => {
    touched.forEach(({ el, prop, value, priority }) => {
      if (value) el.style.setProperty(prop, value, priority);
      else el.style.removeProperty(prop);
    });
    holder.remove();
  };
}

/** Lay a flex row's children right-to-left around capture, then restore.
 * Used for feeds that mirror left/right: panel positions swap while the
 * content inside each panel is untouched (no text mirroring). */
function applyPanelSwap(node: HTMLElement, selector: string): () => void {
  const rows = Array.from(node.querySelectorAll<HTMLElement>(selector));
  if (node.matches(selector)) rows.unshift(node);
  const touched: Array<{ el: HTMLElement; value: string; priority: string }> = [];
  rows.forEach((el) => {
    touched.push({
      el,
      value: el.style.getPropertyValue("flex-direction"),
      priority: el.style.getPropertyPriority("flex-direction"),
    });
    el.style.setProperty("flex-direction", "row-reverse", "important");
  });
  return () => {
    touched.forEach(({ el, value, priority }) => {
      if (value) el.style.setProperty("flex-direction", value, priority);
      else el.style.removeProperty("flex-direction");
    });
  };
}

/** Inline the B&W flatten on SVG internals around capture. Without this the
 * clone carries full-colour eyes (see module doc). Same values as sheet.css
 * — keep the two in sync. */
function applyBwOverrides(root: HTMLElement): () => void {
  if (!root.hasAttribute("data-mey-bw")) return () => {};
  const touched: Array<{ el: HTMLElement; prev: Array<[string, string | null]> }> = [];
  const setPresentation = (el: Element, props: Record<string, string>) => {
    const style = (el as HTMLElement).style;
    const prev: Array<[string, string | null]> = [];
    for (const [prop, value] of Object.entries(props)) {
      prev.push([prop, style.getPropertyValue(prop) || null]);
      style.setProperty(prop, value);
    }
    touched.push({ el: el as HTMLElement, prev });
  };
  const INK: Record<string, Record<string, string>> = {
    "#shape, .mey-eye-part": {
      fill: "#ffffff",
      stroke: "#111111",
      "stroke-width": "7",
      "paint-order": "stroke",
    },
    "#eye": {
      fill: "#ffffff",
      stroke: "#111111",
      "stroke-width": "5",
      "paint-order": "stroke",
    },
    "#pupil": {
      fill: "#111111",
      stroke: "#111111",
      "stroke-width": "3",
    },
  };
  root.querySelectorAll(".mey-eye").forEach((eye) => {
    for (const [selector, props] of Object.entries(INK)) {
      eye.querySelectorAll(selector).forEach((part) => setPresentation(part, props));
    }
  });
  return () => {
    touched.forEach(({ el, prev }) => {
      prev.forEach(([prop, value]) => {
        if (value) el.style.setProperty(prop, value);
        else el.style.removeProperty(prop);
      });
    });
  };
}

/**
 * Export every node matched by `targets` to one multi-page PDF, in order,
 * at exact `mm` page sizes, then download `filename.pdf`.
 *
 * Runs entirely in the browser: each sheet rasterises at print density
 * through the same capture as the on-screen preview, so the PDF matches the
 * preview pixel for pixel. Throws when no page matched.
 */
export async function exportCoverPdf({
  filename,
  targets,
  dpi = COVER_PRINT_DPI,
}: {
  filename: string;
  targets: CoverPdfTarget[];
  dpi?: number;
}): Promise<void> {
  const { domToPng } = await import("modern-screenshot");
  const { jsPDF } = await import("jspdf");
  type Doc = InstanceType<typeof jsPDF>;

  const prevTitle = document.title;
  document.title = filename;
  try {
    let doc: Doc | null = null;
    for (const target of targets) {
      const orientation = target.widthMm > target.heightMm ? "landscape" : "portrait";
      const nodes = Array.from(document.querySelectorAll<HTMLElement>(target.selector));
      if (target.reverse) nodes.reverse();
      for (const node of nodes) {
        const restore = applyExportOverrides(node);
        const restoreBw = applyBwOverrides(node);
        const restoreSwap = target.swapSelector ? applyPanelSwap(node, target.swapSelector) : () => {};
        try {
          await new Promise((r) => window.requestAnimationFrame(() => requestAnimationFrame(r)));
          const dataUrl = await domToPng(node, {
            scale: fitPixelRatio(node, dpi / 96),
            backgroundColor: "#ffffff",
          });
          if (!doc) {
            doc = new jsPDF({
              unit: "mm",
              format: [target.widthMm, target.heightMm],
              orientation,
              compress: true,
            });
          } else {
            doc.addPage([target.widthMm, target.heightMm], orientation);
          }
          doc.addImage(dataUrl, "PNG", 0, 0, target.widthMm, target.heightMm, undefined, "FAST");
        } finally {
          restoreSwap();
          restore();
          restoreBw();
        }
      }
    }
    if (!doc) throw new Error("PDF export found no pages to export.");
    doc.save(`${filename}.pdf`);
  } finally {
    document.title = prevTitle;
  }
}
