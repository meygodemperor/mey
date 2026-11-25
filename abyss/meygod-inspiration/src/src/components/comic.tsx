"use client";

import { useEffect, useRef, useState } from "react";

/** TagBox — rotated highlight tag littered across sections.
 * `tint` overrides the fill with a brand color (ally sections); the
 * color class still owns the text tone. */
export function TagBox({
  children,
  color = "red",
  alt = false,
  size = "md",
  tint,
  className = "",
}: {
  children: React.ReactNode;
  color?: "red" | "ink" | "paper";
  alt?: boolean;
  size?: "sm" | "md" | "lg";
  tint?: string;
  className?: string;
}) {
  const sizes = { sm: "text-xs", md: "text-sm", lg: "text-xl" } as const;
  return (
    <span
      aria-hidden={false}
      className={`tagbox tagbox--${color} ${alt ? "tagbox--alt" : ""} ${sizes[size]} ${className}`}
      style={tint ? { backgroundColor: tint } : undefined}
    >
      {children}
    </span>
  );
}

/** DotsSeal — fading halftone dot field. Tint via --dots-color. */
export function DotsSeal({
  color = "rgba(255,6,6,0.22)",
  gap = "10px",
  className = "",
  style,
}: {
  color?: string;
  gap?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      aria-hidden
      className={`dots dots-seal ${className}`}
      style={{ "--dots-color": color, "--dots-gap": gap, ...style } as React.CSSProperties}
    />
  );
}

/** Reveal — adds .is-in (panel wipe) when scrolled into view, once.
 * Fail-safe: a 1s fallback forces visible so content can never stay
 * clipped if the observer never fires (preview iframe, odd scroll
 * container); visible immediately with no IO support or reduced motion. */
export function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      (typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      setInView(true);
      return;
    }
    let done = false;
    const show = () => {
      if (!done) {
        done = true;
        setInView(true);
      }
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show();
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    const fallback = window.setTimeout(() => {
      show();
      io.disconnect();
    }, 1000);
    return () => {
      window.clearTimeout(fallback);
      io.disconnect();
    };
  }, []);
  return (
    <div ref={ref} className={`panel ${inView ? "is-in" : ""} ${className}`}>
      {children}
    </div>
  );
}

/** Ticker — infinite tenets tape. Duplicate half for the seamless loop. */
export function Ticker({ items }: { items: string[] }) {
  const half = (
    <>
      {items.map((t) => (
        <span key={t} className="mx-6 flex items-center gap-6 whitespace-nowrap font-mono text-xs uppercase tracking-[0.3em]">
          <span className="text-[var(--color-primary)]">✦</span>
          <span>{t}</span>
        </span>
      ))}
    </>
  );
  return (
    <div className="ticker relative z-10 border-y-2 border-[#1a0b0b] bg-white/80 py-2.5">
      <div className="ticker-track">
        {half}
        <span aria-hidden className="flex">
          {half}
        </span>
      </div>
    </div>
  );
}
