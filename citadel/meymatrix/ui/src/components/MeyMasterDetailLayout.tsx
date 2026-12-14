"use client";

import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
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
/**
 * PaneScroller — the pane's scrollport plus a custom thumb. The native
 * scrollbar is hidden on desktop: its track cannot be offset (it spans
 * the scrollport, padding zone included), so the thumb is drawn here
 * instead — track starts exactly at the first card, thumb is black at
 * rest and accent while dragged. Scrolling stays native (wheel/touch/
 * keyboard); the thumb follows scrollTop and can itself be dragged.
 */
function PaneScroller({ children, noScroll }: { children: ReactNode; noScroll?: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startY: number; startScroll: number } | null>(null);
  const thumbHRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  const updateThumb = () => {
    const el = scrollRef.current;
    const th = thumbRef.current;
    if (!el || !th) return;
    const fade = parseFloat(getComputedStyle(el).paddingTop) || 0;
    const trackH = Math.max(0, el.clientHeight - fade);
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const thumbH = Math.max(24, (trackH * el.clientHeight) / Math.max(1, el.scrollHeight));
    thumbHRef.current = thumbH;
    th.style.height = `${thumbH}px`;
    th.style.transform = `translateY(${trackH > thumbH ? (el.scrollTop / maxScroll) * (trackH - thumbH) : 0}px)`;
    th.style.opacity = el.scrollHeight > el.clientHeight ? "1" : "0";
  };

  useLayoutEffect(updateThumb);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateThumb);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function onThumbDown(e: ReactPointerEvent<HTMLDivElement>) {
    const el = scrollRef.current;
    if (!el) return;
    e.preventDefault();
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* no active pointer (synthetic events) — dragging still tracks */
    }
    dragRef.current = { startY: e.clientY, startScroll: el.scrollTop };
    setDragging(true);
  }
  function onThumbMove(e: ReactPointerEvent<HTMLDivElement>) {
    const el = scrollRef.current;
    const drag = dragRef.current;
    if (!el || !drag) return;
    const fade = parseFloat(getComputedStyle(el).paddingTop) || 0;
    const trackH = Math.max(1, el.clientHeight - fade);
    const range = Math.max(1, trackH - thumbHRef.current);
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    el.scrollTop = drag.startScroll + ((e.clientY - drag.startY) / range) * maxScroll;
  }
  function onThumbUp(e: ReactPointerEvent<HTMLDivElement>) {
    dragRef.current = null;
    setDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* capture already released */
    }
  }

  return (
    <>
      <div
        ref={scrollRef}
        onScroll={updateThumb}
        className={[
          "mey-master-detail-layout__scroll",
          noScroll ? "mey-master-detail-layout__scroll--no-scroll" : null,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </div>
      {!noScroll && (
        <div className="mey-master-detail-layout__thumb-track" aria-hidden="true">
          <div
            ref={thumbRef}
            className={["mey-master-detail-layout__thumb", dragging ? "is-dragging" : null].filter(Boolean).join(" ")}
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={onThumbUp}
            onPointerCancel={onThumbUp}
          />
        </div>
      )}
    </>
  );
}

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
        <PaneScroller>{list}</PaneScroller>
      </section>
      <section aria-label={detailLabel} data-mey-master-detail-detail className="mey-master-detail-layout__detail">
        {onBack ? (
          <div className="mey-master-detail-layout__back">
            <MeyActionButton element="sun" color="sun" icon="arrowLeft" label={backLabel} size="md" onClick={onBack} />
            <span className="mey-master-detail-layout__back-label">{backLabel}</span>
          </div>
        ) : null}
        <PaneScroller noScroll={!detailScroll}>{detail}</PaneScroller>
      </section>
    </div>
  );
}
