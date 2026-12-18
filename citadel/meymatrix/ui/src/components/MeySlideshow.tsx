"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type TouchEvent } from "react";
import "./mey-slideshow.css";

export interface MeySlideContext {
  /** Jump to a slide by zero-based index (clamped). */
  goToIndex: (index: number) => void;
  /** Jump to a slide by its stable id (no-op if unknown). */
  goToId: (id: string) => void;
  /** Zero-based index of the slide being rendered. */
  index: number;
  /** Total slide count. */
  count: number;
}

export interface MeySlide {
  /** Stable id — the deep-link hash (`#<id>`; first slide = no hash). */
  id: string;
  /** Human label — progress rail, aria, live region. */
  label: string;
  /** Slide body, or a render function receiving navigation context. */
  content: ReactNode | ((ctx: MeySlideContext) => ReactNode);
}

export interface MeySlideshowProps {
  slides: MeySlide[];
  /** Escape key + exit affordance handler. Omit for no exit chrome. */
  onExit?: () => void;
  /**
   * Header chrome per slide: "always" (default, brand + exit bar on every
   * slide), "first-slide" (full header only on slide 1; later slides have
   * no top chrome at all), or "none" (no top bar on any slide — exit
   * remains via Escape; the bottom counter/rail/nav controls stay).
   */
  headerMode?: "always" | "first-slide" | "none";
  /** Exit affordance label (default "Exit"). */
  exitLabel?: string;
  /** Header brand slot (wordmark + deck name), rendered left. */
  brand?: ReactNode;
  /** Region label for assistive tech (default "Slideshow"). */
  label?: string;
  /**
   * True full-screen mode: fixed inset-0 above all app chrome
   * (override `--mey-slideshow-z-index`, default 80 — above the PWA
   * prompt layer 66), solid surface background, 100dvh exactly. Use
   * when the app shell always wraps the route (no footer/nav-free
   * route group to mount into); otherwise prefer MeySlideshowShell.
   */
  fullscreen?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeySlideshow — the kit presentation deck. Full-viewport slides with
 * keyboard navigation (arrows/space/PageUp/PageDown/Home/End, Escape
 * exits via `onExit`), touch swipe (48px), slide deep links via URL
 * hash synced with replaceState (first slide = no hash), progress
 * rail with aria-current, prev/next buttons, slide counter, sr-only
 * live status, viewport scroll-lock (restoring prior overflow) and
 * print styles (chrome hidden, one slide per page). Theme via
 * MeyShell binding + `--mey-*` tokens only — no app specifics.
 */
export function MeySlideshow({
  slides,
  onExit,
  headerMode = "always",
  exitLabel = "Exit",
  brand,
  label = "Slideshow",
  fullscreen = false,
  className,
  style,
}: MeySlideshowProps) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const last = slides.length - 1;

  const clamp = useCallback(
    (value: number) => Math.max(0, Math.min(Math.max(last, 0), value)),
    [last],
  );
  const goTo = useCallback((next: number) => setIndex(clamp(next)), [clamp]);
  const goToId = useCallback(
    (id: string) => {
      const found = slides.findIndex((slide) => slide.id === id);
      if (found >= 0) setIndex(found);
    },
    [slides],
  );
  const step = useCallback((delta: number) => setIndex((current) => clamp(current + delta)), [clamp]);

  // Read the deep link once, then lock the page to the viewport.
  useEffect(() => {
    const found = slides.findIndex((slide) => slide.id === window.location.hash.replace(/^#/, ""));
    if (found >= 0) setIndex(found);
    setReady(true);

    const html = document.documentElement;
    const body = document.body;
    const previousBody = body.style.overflow;
    const previousHtml = html.style.overflow;
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    deckRef.current?.focus({ preventScroll: true });

    return () => {
      body.style.overflow = previousBody;
      html.style.overflow = previousHtml;
    };
    // Deep-link read + scroll lock run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the URL in step with the current slide so a deck link is shareable.
  // Depend on the active slide id, not the slides array: parents that build
  // the array inline recreate its identity every render, and re-running
  // replaceState on identity churn can trip the browser rate limit
  // (>100 calls / 10s) once Next's router reacts to each hash write.
  const activeId = slides[index]?.id;
  useEffect(() => {
    if (!ready) return;
    const hash = !activeId || index === 0 ? "" : `#${activeId}`;
    const target = `${window.location.pathname}${hash}`;
    const current = `${window.location.pathname}${window.location.hash}`;
    if (target !== current) window.history.replaceState(null, "", target);
  }, [index, ready, activeId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
          event.preventDefault();
          step(1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          step(-1);
          break;
        case "Home":
          event.preventDefault();
          goTo(0);
          break;
        case "End":
          event.preventDefault();
          goTo(last);
          break;
        case "Escape":
          if (onExit) {
            event.preventDefault();
            onExit();
          }
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo, last, onExit, step]);

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchX.current = event.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchX.current == null) return;
    const end = event.changedTouches[0]?.clientX ?? touchX.current;
    const delta = end - touchX.current;
    touchX.current = null;
    if (Math.abs(delta) < 48) return;
    step(delta < 0 ? 1 : -1);
  };

  if (slides.length === 0) return null;

  const ctx: MeySlideContext = { goToIndex: goTo, goToId, index, count: slides.length };
  const classes = ["mey-slideshow", fullscreen ? "mey-slideshow--fullscreen" : null, className]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={deckRef}
      className={classes}
      style={style}
      tabIndex={-1}
      role="region"
      aria-roledescription="slideshow"
      aria-label={label}
      data-mey-slideshow
    >
      <header
        className={
          headerMode === "none" || (headerMode === "first-slide" && index > 0)
            ? "mey-slideshow__top mey-slideshow__top--hidden"
            : "mey-slideshow__top"
        }
      >
        {headerMode !== "none" && (headerMode === "always" || index === 0) ? (
          <>
            {brand}
            {onExit ? (
              <button type="button" className="mey-slideshow__exit" onClick={onExit}>
                {exitLabel} <span aria-hidden="true">✕</span>
              </button>
            ) : null}
          </>
        ) : null}
      </header>

      <div className="mey-slideshow__stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {slides.map((slide, i) => (
          <section
            key={slide.id}
            className="mey-slide"
            data-active={i === index}
            aria-hidden={i !== index}
            aria-label={`${i + 1} of ${slides.length}: ${slide.label}`}
          >
            <div className="mey-slide__inner">
              {typeof slide.content === "function"
                ? (slide.content as (ctx: MeySlideContext) => ReactNode)({ ...ctx, index: i })
                : slide.content}
            </div>
          </section>
        ))}
      </div>

      <footer className="mey-slideshow__controls">
        <p className="mey-slideshow__counter">
          <strong>{String(index + 1).padStart(2, "0")}</strong> / {slides.length}
        </p>

        <div className="mey-slideshow__rail" role="group" aria-label="Slide progress">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              className="mey-slideshow__rail-btn"
              aria-label={`Slide ${i + 1}: ${slide.label}`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>

        <div className="mey-slideshow__nav">
          <button
            type="button"
            className="mey-slideshow__nav-btn"
            onClick={() => step(-1)}
            disabled={index === 0}
            aria-label="Previous slide"
          >
            ←
          </button>
          <button
            type="button"
            className="mey-slideshow__nav-btn"
            onClick={() => step(1)}
            disabled={index === last}
            aria-label="Next slide"
          >
            →
          </button>
        </div>

        <p className="mey-slideshow__hint" aria-hidden="true">
          ← → · Esc
        </p>
      </footer>

      <p className="sr-only" role="status" aria-live="polite">
        {`Slide ${index + 1} of ${slides.length}: ${slides[index]?.label ?? ""}`}
      </p>
    </div>
  );
}
