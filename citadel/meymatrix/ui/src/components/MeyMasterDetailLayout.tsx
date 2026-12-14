"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { MeyActionButton } from "./MeyActionButton";
import "./mey-master-detail-layout.css";

export interface MeyMasterDetailLayoutProps extends HTMLAttributes<HTMLDivElement> {
  /** Left pane content — the card list (MeyActionCards). */
  list: ReactNode;
  /** Right pane content — the selected item's detail. */
  detail: ReactNode;
  /** Accessible name for the list pane. Default "List". */
  listLabel?: string;
  /** Accessible name for the detail pane. Default "Detail". */
  detailLabel?: string;
  /** Which pane shows below the md breakpoint. Desktop always shows both. Default "list". */
  mobileView?: "list" | "detail";
  /** Renders the mobile-only back button above the detail pane. */
  onBack?: () => void;
  /** Back button label (aria + visible text). Default "Back". */
  backLabel?: string;
  /**
   * Detail pane scrolls itself on desktop (default). Set false for
   * viewport-fit stages (e.g. a mandala that must fit without scrolling);
   * the pane height still caps at --mey-master-detail-height.
   */
  detailScroll?: boolean;
}

/**
 * MeyMasterDetailLayout — the standardized side-by-side shell: a card
 * list beside its detail pane on desktop (max-width 4xl, 19rem list),
 * two distinct pages on mobile. Pane heights cap at
 * --mey-master-detail-height (default: 100dvh minus the wallpaper inset
 * and a chrome allowance — apps override the slot for their nav height).
 * Client component because `onBack` is a callback.
 */
export function MeyMasterDetailLayout({
  list,
  detail,
  listLabel = "List",
  detailLabel = "Detail",
  mobileView = "list",
  onBack,
  backLabel = "Back",
  detailScroll = true,
  className,
  style,
  ...rest
}: MeyMasterDetailLayoutProps) {
  return (
    <div
      className={["mey-master-detail-layout", className].filter(Boolean).join(" ")}
      style={style}
      data-mey-master-detail-layout
      data-mobile-view={mobileView}
      {...rest}
    >
      <section aria-label={listLabel} data-mey-master-detail-list className="mey-master-detail-layout__list">
        <div className="mey-master-detail-layout__scroll">{list}</div>
      </section>
      <section aria-label={detailLabel} data-mey-master-detail-detail className="mey-master-detail-layout__detail">
        {onBack ? (
          <div className="mey-master-detail-layout__back">
            <MeyActionButton element="sun" color="sun" icon="arrowLeft" label={backLabel} size="md" onClick={onBack} />
            <span className="mey-master-detail-layout__back-label">{backLabel}</span>
          </div>
        ) : null}
        <div
          className={[
            "mey-master-detail-layout__scroll",
            detailScroll ? null : "mey-master-detail-layout__scroll--no-scroll",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {detail}
        </div>
      </section>
    </div>
  );
}
