"use client";

import { useEffect, useState, type RefObject } from "react";

export interface PrintPageFit {
  sheets: number;
  /** Worst overflow over the page in mm, 0 when everything fits. */
  worstMm: number;
  fits: boolean;
  measured: boolean;
  /** Screen chrome that would also print (no print-media rule hides it).
   * Such chrome widens the print layout, so the printer shrinks the whole
   * job and the paper comes out smaller than the preview. */
  chromePrints?: boolean;
}

/** CSS px per mm at 96dpi — matches the historical A4-fit checker. */
const PX_TO_MM = 25.4 / 96;

/** Screen-only chrome convention: hidden in print via a print-media rule. */
const CHROME_SELECTOR = ".asset-no-print, .mey-no-print";

/**
 * True when some print-media stylesheet rule (`display: none`) hides `el`.
 * Screen `getComputedStyle` can't see print media, so scan the document's
 * own stylesheets for a matching print rule instead. Cross-origin sheets
 * are unreadable and skipped; when nothing can be determined the element
 * counts as hidden (no false alarms).
 */
function hiddenInPrint(el: Element, doc: Document): boolean {
  if (!(el instanceof HTMLElement)) return true;
  if (el.hidden) return true;
  try {
    if (getComputedStyle(el).display === "none") return true;
  } catch {
    return true;
  }
  const names = new Set<string>([el.tagName.toLowerCase()]);
  el.classList.forEach((c) => names.add(`.${c}`));
  if (el.id) names.add(`#${el.id}`);
  try {
    for (const sheet of Array.from(doc.styleSheets)) {
      let rules: CSSRuleList | null = null;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // cross-origin stylesheet
      }
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSMediaRule && /\bprint\b/.test(rule.media.mediaText)) {
          for (const inner of Array.from(rule.cssRules)) {
            if (inner instanceof CSSStyleRule && inner.style.display === "none") {
              const sel = inner.selectorText;
              for (const n of names) {
                if (sel.includes(n)) return true;
              }
            }
          }
        }
      }
    }
  } catch {
    return true;
  }
  return false;
}

/**
 * usePrintPageFit — the shared page-fit checker, default for every print
 * asset. Measures each `.mey-print-sheet` / `.asset-sheet` under `ref`
 * against the page box and reports the worst overflow, and verifies that
 * screen-only chrome (`.asset-no-print`, `.mey-no-print`) is actually
 * hidden by a print-media rule — chrome that prints widens the layout and
 * shrinks the whole job, so it fails the check. Screen-only indicator
 * logic; print sizing itself is exact CSS mm.
 */
export function usePrintPageFit(
  ref: RefObject<HTMLElement | null>,
  pageW = 210,
  pageH = 297,
): PrintPageFit {
  const [fit, setFit] = useState<PrintPageFit>({ sheets: 0, worstMm: 0, fits: false, measured: false });

  useEffect(() => {
    const measure = () => {
      const root = ref.current;
      if (!root) return;
      const sheets = Array.from(root.querySelectorAll<HTMLElement>(".mey-print-sheet, .asset-sheet"));
      if (sheets.length === 0) return;
      let worst = 0;
      for (const el of sheets) {
        const r = el.getBoundingClientRect();
        worst = Math.max(worst, r.width * PX_TO_MM - pageW, r.height * PX_TO_MM - pageH);
      }
      const doc = root.ownerDocument ?? document;
      const leaking = Array.from(doc.querySelectorAll(CHROME_SELECTOR)).filter(
        (el) => !hiddenInPrint(el, doc),
      ).length;
      setFit({
        sheets: sheets.length,
        worstMm: worst > 0.5 ? worst : 0,
        fits: worst <= 0.5 && leaking === 0,
        measured: true,
        chromePrints: leaking > 0,
      });
    };
    measure();
    window.addEventListener("resize", measure);
    const ro = new ResizeObserver(measure);
    const root = ref.current;
    if (root) {
      ro.observe(root);
      root.querySelectorAll(".mey-print-sheet, .asset-sheet").forEach((el) => ro.observe(el));
    }
    return () => {
      window.removeEventListener("resize", measure);
      ro.disconnect();
    };
  }, [ref, pageW, pageH]);

  return fit;
}

export function MeyPrintFitBadge({ fit, className }: { fit: PrintPageFit; className?: string }) {
  const state = !fit.measured ? "unknown" : fit.chromePrints ? "false" : fit.fits ? "true" : "false";
  return (
    <span
      className={["mey-print-fit", className].filter(Boolean).join(" ")}
      data-fit={state}
      aria-live="polite"
      title={`Do the sheets fit one A4 page (210 × 297mm)?${fit.sheets > 1 ? ` ${fit.sheets} sheets.` : ""}${fit.chromePrints ? " Screen chrome would also print." : ""}`}
    >
      {!fit.measured
        ? "A4 · measuring…"
        : fit.chromePrints
          ? "A4 ⚠ chrome prints"
          : fit.fits
            ? `A4 ✓ fits${fit.sheets > 1 ? ` ×${fit.sheets}` : ""}`
            : `A4 ⚠ +${fit.worstMm.toFixed(1)}mm`}
    </span>
  );
}
