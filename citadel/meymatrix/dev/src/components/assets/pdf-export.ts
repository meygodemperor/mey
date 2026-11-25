/**
 * Client-side PDF export — the dedicated export system for every asset.
 *
 * Each printable sheet already lives in the DOM at its true physical size
 * (`mm` layout under an `@page` rule), and the PNG pipeline (`html-to-image`
 * + `applyExportOverrides`) already rasterises any sheet faithfully. PDF
 * export is that same raster, stitched into real PDF pages at exact `mm`
 * dimensions with jsPDF — no server route, no headless browser, no driver.
 * What you see in the preview is what prints.
 *
 * One `PdfTarget` is one run of same-size pages pulled from the live DOM, in
 * document order. Multi-sheet books (and the pamphlet's two faces) become one
 * multi-page PDF.
 */

export interface PdfTarget {
  /** Selector for the page node(s), e.g. `.gwf-sheet`. Every match exports. */
  selector: string;
  /** Exact PDF page width, mm. Must match the sheet's CSS width. */
  widthMm: number;
  /** Exact PDF page height, mm. Must match the sheet's CSS height. */
  heightMm: number;
}

/** Print raster density — 300 DPI ≈ 11.81 px per mm. */
export const PRINT_DPI = 300;

/** Hard ceiling so a print-DPI render can never OOM the browser. */
export const MAX_EXPORT_PIXELS = 20_000_000;

/**
 * Pixel ratio for a node at the given scale, clamped to the export ceiling.
 * `scale` is relative to CSS pixels (`1` = the sheet's real CSS size).
 */
export function fitPixelRatio(node: HTMLElement, scale: number): number {
  const w = node.offsetWidth || 1;
  const h = node.offsetHeight || 1;
  return Math.max(0.05, Math.min(scale, Math.sqrt(MAX_EXPORT_PIXELS / (w * h))));
}

/**
 * Inline overrides applied to the live target around capture so the
 * serialized clone carries them.
 *
 * html-to-image rasterises via SVG-as-`<img>`, where CSS `filter: blur()`
 * does not paint. Rewrite each `blur(Npx)` to a real SVG `feGaussianBlur`
 * (`stdDeviation = N/2`) defined inside the cloned subtree, which does.
 * Masks and blend modes are neutralised — they don't survive foreignObject.
 */
export function applyExportOverrides(root: HTMLElement): () => void {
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

    const id = `mey-export-blur-${blurSeq++}`;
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

/** Rasterise one sheet node to a PNG data URL at the given pixel ratio. */
export async function renderSheetPng(node: HTMLElement, pixelRatio: number): Promise<string> {
  const { toPng } = await import("html-to-image");
  const restore = applyExportOverrides(node);
  const restoreBw = applyBwOverrides(node);
  try {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return await toPng(node, {
      pixelRatio,
      cacheBust: true,
      backgroundColor: "#ffffff",
      style: { transform: "none", transformOrigin: "top left" },
    });
  } finally {
    restore();
    restoreBw();
  }
}

/**
 * B&W flattening for SVG internals. html-to-image inlines computed styles per
 * HTML node but deep-clones SVG subtrees untouched — and embeds no document
 * stylesheets — so stylesheet-only rules never reach the raster. The shared
 * `data-mey-bw` fill/stroke overrides show on screen, but eyes export in full
 * colour. When the sheet asks for B&W, inline the flattened presentation
 * values on the live SVG nodes around capture (reverted after), so the clone
 * carries them. Mirrors the sheet.css B&W eye rules — keep the two in sync.
 */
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
  // Selector → flattened presentation. Same values as sheet.css.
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
 * Runs entirely in the browser: each sheet renders at print DPI through the
 * same pipeline as the PNG export, so the PDF matches the preview pixel for
 * pixel. Throws when no page matched — callers surface the failure.
 */
export async function exportSheetsToPdf({
  filename,
  targets,
  dpi = PRINT_DPI,
}: {
  filename: string;
  targets: PdfTarget[];
  dpi?: number;
}): Promise<void> {
  const { jsPDF } = await import("jspdf");
  type Doc = InstanceType<typeof jsPDF>;

  const prevTitle = document.title;
  document.title = filename;
  try {
    let doc: Doc | null = null;
    for (const target of targets) {
      const orientation = target.widthMm > target.heightMm ? "landscape" : "portrait";
      const nodes = Array.from(document.querySelectorAll<HTMLElement>(target.selector));
      for (const node of nodes) {
        const dataUrl = await renderSheetPng(node, fitPixelRatio(node, dpi / 96));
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
      }
    }
    if (!doc) throw new Error("PDF export found no pages to export.");
    doc.save(`${filename}.pdf`);
  } finally {
    document.title = prevTitle;
  }
}
