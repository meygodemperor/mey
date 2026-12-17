"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { themeVarsFor, useMeyMode } from "../brand/MeyMode";
import { cn } from "../cn";
import "./MeyLandingHero.css";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface MeyLandingHeroProps {
  /** Element brand — selects tokens/implementation. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Anchor id. Default "top". */
  id?: string;
  /** Sigil / eye (pass `fluid`). */
  eye?: ReactNode;
  /** Wordmark / lockup. */
  title?: ReactNode;
  /** Tilted caption tag. */
  caption?: ReactNode;
  /** Supporting paragraph. */
  subtitle?: ReactNode;
  /** CTA row. */
  actions?: ReactNode;
  /** Trust strip. */
  trust?: ReactNode;
  /** Measure and scale the stack so it always fits one viewport. Default true. */
  fit?: boolean;
  /** Height reserved for the sticky nav, e.g. "5.5rem". Default "5.5rem". */
  offset?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyLandingHeroImplProps extends MeyLandingHeroProps {
  element: MeyElement;
}

/**
 * MeyLandingHero — a full-viewport landing hero that always fits. The pieces
 * (eye · title · caption · subtitle · actions · trust) are slots, styled by the
 * app; the component only handles layout and, when `fit`, measures the natural
 * height and scales the whole stack down to fit the viewport — never hiding a
 * piece. An element may replace it via `components.MeyLandingHero`.
 */
export function MeyLandingHero(props: MeyLandingHeroProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyLandingHero");
  const Impl = resolveMeyComponent<MeyLandingHeroImplProps>(
    element,
    "MeyLandingHero",
    MeyLandingHeroImpl,
  );
  return <Impl {...props} element={element} />;
}

export function MeyLandingHeroImpl({
  element,
  id = "top",
  eye,
  title,
  caption,
  subtitle,
  actions,
  trust,
  fit = true,
  offset = "5.5rem",
  className,
  style,
}: MeyLandingHeroImplProps) {
  const { mode, packId } = useMeyMode();
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [titleScale, setTitleScale] = useState(1);

  useIsoLayoutEffect(() => {
    if (!fit) return;
    let frame = 0;
    const measure = () => {
      const section = sectionRef.current;
      const content = contentRef.current;
      if (!section || !content) return;
      const avail = section.clientHeight;
      const natural = content.offsetHeight;
      if (avail > 0 && natural > 0) {
        setScale(Math.max(0.2, Math.min(1, (avail * 0.98) / natural)));
      }
      // Width-fit the title (its own lockup may be wider than the viewport).
      const titleEl = titleRef.current;
      if (titleEl) {
        const cw = content.clientWidth;
        const tw = titleEl.scrollWidth;
        setTitleScale(cw > 0 && tw > 0 ? Math.min(1, (cw * 0.98) / tw) : 1);
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    schedule();
    const ro = new ResizeObserver(schedule);
    if (sectionRef.current) ro.observe(sectionRef.current);
    if (contentRef.current) ro.observe(contentRef.current);
    window.addEventListener("resize", schedule);
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(schedule).catch(() => {});
    }
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [fit]);

  return (
    <section
      ref={sectionRef}
      id={id}
      data-mey-landing-hero
      data-element={element}
      className={cn(
        "relative z-10 mx-auto flex w-full max-w-[1200px] flex-col px-6 text-center",
        className,
      )}
      style={{
        ...themeVarsFor(element, mode, packId),
        ...(fit
          ? {
              height: `calc(100svh - ${offset})`,
              minHeight: "360px",
              overflow: "hidden",
              display: "grid",
              placeItems: "center",
            }
          : {}),
        ...style,
      }}
    >
      <div
        ref={contentRef}
        className="mey-hero__content"
        style={{
          transform: fit ? `scale(${scale})` : undefined,
          transformOrigin: "center center",
          willChange: fit ? "transform" : undefined,
        }}
      >
        {eye != null && <div className="mey-hero__eye">{eye}</div>}
        {title != null && (
          <div
            ref={titleRef}
            className="mey-hero__title"
            style={{
              transform: fit && titleScale < 1 ? `scale(${titleScale})` : undefined,
              transformOrigin: "center center",
            }}
          >
            {title}
          </div>
        )}
        {caption != null && <div className="mey-hero__caption">{caption}</div>}
        {subtitle != null && <p className="mey-hero__subtitle">{subtitle}</p>}
        {actions != null && <div className="mey-hero__actions">{actions}</div>}
        {trust != null && <div className="mey-hero__trust">{trust}</div>}
      </div>
    </section>
  );
}
