"use client";

/**
 * HeroStage — the live MeyHero composite night sky, layer by layer:
 * horizon glow (kit blooms) · wind currents ×2 · sky rays (kit rays) ·
 * sky spots · city skyline SVG · rising embers canvas · film grain.
 * The kit layers paint from the water pack's stage voices; the wind,
 * spots, city and embers (no kit equivalent) compose here as app stage
 * furniture via MeyBackground children. Runs the live stage's canonical
 * tuning (all FX on, density 66, speed 0.6, opacity 0.8, grain on) and
 * stills under reduced-motion or calm/off motion policy.
 */
import { useEffect, useRef } from "react";
import { MeyBackground, type MeyBackgroundLayer } from "@meymatrix/ui/background";

const CITY_PATH =
  "M0,160 L0,120 L60,120 L60,90 L110,90 L110,110 L170,110 L170,70 L230,70 L230,100 L300,100 L300,60 L340,60 L340,40 L360,40 L360,60 L400,60 L400,110 L470,110 L470,80 L540,80 L540,120 L620,120 L620,95 L690,95 L690,55 L750,55 L750,105 L820,105 L820,75 L890,75 L890,115 L960,115 L960,65 L1030,65 L1030,100 L1100,100 L1100,85 L1170,85 L1170,120 L1250,120 L1250,90 L1320,90 L1320,110 L1440,110 L1440,160 Z";

const CITY_WINDOWS: ReadonlyArray<readonly [number, number]> = [
  [185, 82],
  [315, 72],
  [705, 68],
  [975, 78],
  [1265, 100],
  [90, 100],
  [560, 92],
  [1210, 98],
];

interface Ember {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  gold: boolean;
  sigil: boolean;
  tw: number;
}

/** Rising deed-sparks, after the live canvas: twinkle, sine drift, wrap. */
function Embers({ density, speed, opacity }: { density: number; speed: number; opacity: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let visible = true;
    let w = 0;
    let h = 0;
    let parts: Ember[] = [];

    const seed = () => {
      const mobile = w < 768;
      const count = Math.round((density / 100) * (mobile ? 25 : 60));
      parts = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2,
        vy: 0.2 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 0.3,
        gold: Math.random() < 0.25,
        sigil: Math.random() < 0.18,
        tw: Math.random() * Math.PI * 2,
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1 : 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    resize();
    window.addEventListener("resize", resize);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.tw += 0.05 * speed;
        p.y -= p.vy * speed;
        p.x += p.vx * speed + 0.2 * Math.sin(p.tw);
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        const a = (0.25 + 0.55 * Math.abs(Math.sin(p.tw))) * opacity;
        const fill = p.gold ? `rgba(255,255,255,${a})` : `rgba(214,232,255,${a})`;
        if (p.sigil) {
          ctx.font = `${Math.round(5 * p.r)}px sans-serif`;
          ctx.fillStyle = fill;
          ctx.fillText("✦", p.x, p.y);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = fill;
          ctx.fill();
        }
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      io.disconnect();
    };
  }, [density, speed, opacity]);

  return <canvas ref={ref} className="water-stage-embers" aria-hidden="true" />;
}

export function HeroStage() {
  const effects = ["horizon", "wind", "rays", "spots", "city", "embers"];
  const density = 66;
  const speed = 0.6;
  const opacity = 0.8;
  const grain = true;

  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motionOn = !reduced;
  const calm = false;
  const c = (e: number) => Math.min(1, e * opacity);
  const has = (id: string) => effects.includes(id);

  const showHorizon = has("horizon") || has("wind");
  const showWind = has("wind") && motionOn && !calm;
  const showRays = has("rays") && motionOn && !calm;
  const showSpots = has("spots");
  const showCity = has("city");
  const showEmbers = has("embers") && motionOn && !calm;

  const layers: MeyBackgroundLayer[] = [];
  if (showHorizon) layers.push("blooms");
  if (showRays) layers.push("rays");

  const windDuration = `${26 / Math.max(0.2, speed)}s`;

  return (
    <MeyBackground
      layers={layers}
      style={
        {
          "--water-wind-duration": windDuration,
          "--water-rays-duration": `${28 / Math.max(0.2, speed)}s`,
          "--water-rays-opacity": 0.06 * opacity,
        } as React.CSSProperties
      }
    >
      {showWind && (
        <>
          <div className="water-stage-wind" style={{ opacity: c(1) }} aria-hidden="true" />
          <div className="water-stage-wind water-stage-wind--soft" style={{ opacity: c(0.8) }} aria-hidden="true" />
        </>
      )}
      {showSpots && (
        <>
          <div className="water-stage-spot water-stage-spot--left" style={{ opacity: c(1) }} aria-hidden="true" />
          <div className="water-stage-spot water-stage-spot--right" style={{ opacity: c(1) }} aria-hidden="true" />
        </>
      )}
      {showCity && (
        <svg
          className="water-stage-city"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          style={{ opacity: 0.5 * c(1) }}
          aria-hidden="true"
        >
          <path d={CITY_PATH} fill="#020917" />
          {CITY_WINDOWS.map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="5" height="7" fill="#7df0f8" opacity="0.5">
              <animate attributeName="opacity" values="0.5;0.15;0.5" dur={`${2 + (i % 4)}s`} repeatCount="indefinite" />
            </rect>
          ))}
        </svg>
      )}
      {showEmbers && <Embers density={density} speed={speed} opacity={opacity} />}
      {grain && <div className="mey-stage__layer mey-stage__layer--grain" aria-hidden="true" />}
    </MeyBackground>
  );
}
