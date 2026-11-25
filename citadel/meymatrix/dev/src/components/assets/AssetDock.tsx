"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import ExportMenu from "./ExportMenu";
import type { PdfTarget } from "./pdf-export";

export interface AssetDockProps {
  /** Screen-only title shown in the dock. */
  title: string;
  /** Base filename (no extension) for exports. */
  filename: string;
  /** Selectors for the element(s) to rasterise for PNG. Every match exports. */
  pngTargets?: string[];
  /** Same-size page runs for the PDF button. Absent → no PDF button. */
  pdfTargets?: PdfTarget[];
  /** Fit badge (measured by the page — the dock owns no refs). */
  badge?: ReactNode;
  /** Toggles, voice/mono badges, print menus, screen-only controls. */
  extra?: ReactNode;
  /** Print hint line (paper, margins, scale). */
  hint?: string;
  /** Back link target. Default `/assets`. */
  backHref?: string;
}

/**
 * AssetDock — the shared export control for every generated asset, as a
 * bottom-left dialog. Open by default; minimizes to one ambient button.
 *
 * The open panel is an ambient `MeyCard` dialog with the back link, title,
 * fit badge, extras and the `ExportMenu`. Both resolve the ambient site
 * element, so the dock follows meymatrix/dev's variable element. Screen-only:
 * never prints, never exports (it lives outside every export node).
 */
export default function AssetDock({
  title,
  filename,
  pngTargets = [],
  pdfTargets = [],
  badge,
  extra,
  hint,
  backHref = "/assets",
}: AssetDockProps) {
  const [open, setOpen] = useState(true);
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

  return (
    <div ref={rootRef} className="asset-dock asset-no-print">
      {open ? (
        <MeyCard
          role="dialog"
          aria-label={`${title} — controls`}
          className="asset-dock__panel"
          style={{ "--card-pad": "0.8rem", "--card-radius": "0.75rem" } as CSSProperties}
        >
          <div className="asset-dock__head">
            <Link className="asset-btn" href={backHref}>
              ← Assets
            </Link>
            <span className="asset-dock__title">{title}</span>
            <MeyButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              aria-label="Minimize controls"
            >
              ×
            </MeyButton>
          </div>
          {badge}
          {extra}
          {hint ? <p className="asset-dock__hint">{hint}</p> : null}
          <ExportMenu filename={filename} pngTargets={pngTargets} pdfTargets={pdfTargets} />
        </MeyCard>
      ) : (
        <MeyButton
          type="button"
          size="sm"
          aria-haspopup="dialog"
          aria-expanded={false}
          onClick={() => setOpen(true)}
        >
          Controls ▾
        </MeyButton>
      )}
    </div>
  );
}
