"use client";

/**
 * Hero — the watcher front door: floating hat-eye mark (pupil tracks the
 * pointer), the giant split MeyHero lockup, shiny headline, CTAs and the
 * gold point chips. First viewport only; the rest of the page composes
 * around it in app/page.tsx.
 */
import { useRef, useState } from "react";
import { MeyButton, MeyTag } from "@meymatrix/ui";
import { HERO_CHIPS } from "@/lib/data";
import { HeroMark } from "./HeroMark";

export function Hero() {
  const markRef = useRef<HTMLDivElement>(null);
  const [pupil, setPupil] = useState({ x: 0, y: 0 });

  const track = (e: React.MouseEvent) => {
    const el = markRef.current?.getBoundingClientRect();
    if (!el) return;
    const cx = el.left + el.width / 2;
    const cy = el.top + el.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const len = Math.hypot(dx, dy) || 1;
    const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
    setPupil({ x: clamp((dx / len) * 22, 22), y: clamp((dy / len) * 14, 14) });
  };

  return (
    <section
      id="top"
      className="relative z-10 flex min-h-[calc(100dvh-64px)] flex-col items-center justify-center gap-4 px-6 pb-8 pt-32 text-center"
      onMouseMove={track}
      onMouseLeave={() => setPupil({ x: 0, y: 0 })}
    >
      <div ref={markRef} className="water-float mb-0 w-[220px] sm:w-[440px]">
        <div style={{ width: "100%", aspectRatio: "1" }}>
          <HeroMark pupilOffset={pupil} />
        </div>
      </div>

      <div
        className="leading-none"
        style={{ filter: "var(--mark-glow, drop-shadow(0 0 18px rgba(0,102,255,.55)) drop-shadow(0 0 64px rgba(0,102,255,.35)))" }}
        aria-label="MeyHero"
      >
        <span
          className="font-bold leading-none"
          style={{
            fontFamily: "var(--font-logo)",
            fontSize: "clamp(3.2rem, 13vw, 6rem)",
            color: "var(--mey-text)",
          }}
        >
          Mey
        </span>
        <span
          className="water-gradient font-bold leading-none"
          style={{
            fontFamily: "var(--mey-font-hero, var(--font-hero))",
            fontSize: "calc(clamp(3.2rem, 13vw, 6rem) * var(--hero-scale, 1.2))",
            marginLeft: "var(--hero-overlap, -0.05em)",
            letterSpacing: "var(--hero-spacing, -0.04em)",
            color: "var(--hero-color, transparent)",
          }}
        >
          Hero
        </span>
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color: "var(--mey-text-muted)" }}>
        Social media for heroes
      </p>

      <h1 className="water-shiny max-w-3xl text-center text-3xl font-bold leading-[1.15] sm:text-4xl md:text-5xl">
        The Eye Sees What You Do.
      </h1>

      <p className="max-w-2xl text-lg" style={{ color: "var(--mey-text-muted)" }}>
        MeyHero turns real good into{" "}
        <strong style={{ color: "var(--mey-text)" }}>Hero Points</strong>. Choose your path, log
        your deeds, rise as a real-life champion — ranked by deeds, not follows.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <MeyButton href="#waitlist">Earn Your First Hero Points</MeyButton>
        <MeyButton href="#how" variant="outline">
          See How Points Work
        </MeyButton>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {HERO_CHIPS.map((chip) => (
          <MeyTag key={chip} variant="default" className="rounded-full px-3 py-1 font-mono text-[11px]" style={{ textTransform: "none" }}>
            {chip}
          </MeyTag>
        ))}
      </div>
    </section>
  );
}
