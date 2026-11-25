"use client";

import { useEffect, useRef } from "react";
import { motionAllowed, useTheme } from "@/lib/store";

/**
 * Rally-born viewport-ambient background stage for MeyVanguard.
 * RULE: no layer takes x/y from any element — viewport coords + time only.
 * Pink-only. No MeyHero blue-sky reuse, no yellow.
 */
export default function BackgroundStage() {
  const { effects, density, speed, opacity, sigilMix, grain, motion } = useTheme();
  const allow = motionAllowed(motion);
  const calm = motion === "calm";
  const effOpacity = (base: number) => Math.min(1, base * opacity);

  return (
    <div className="bg-stage" aria-hidden="true">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id="vanguard-wave">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.09" numOctaves="2" result="n">
              <animate attributeName="baseFrequency" values="0.012 0.09;0.016 0.12;0.012 0.09" dur="9s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="26" />
          </filter>
        </defs>
      </svg>
      {(effects.includes("horizon") || effects.includes("march")) && (
        <div className="horizon-glow" style={{ opacity: effOpacity(1) }} />
      )}
      {effects.includes("march") && allow && !calm && (
        <div
          className="march-lines"
          style={
            {
              opacity: effOpacity(1),
              "--march-duration": `${18 / Math.max(0.2, speed)}s`,
              "--march-opacity": 0.1 * opacity,
            } as React.CSSProperties
          }
        />
      )}
      {effects.includes("sweep") && allow && !calm && (
        <>
          <div
            className="sweep-beam sweep-beam--left"
            style={{ opacity: effOpacity(1), "--sweep-duration": "24s" } as React.CSSProperties}
          />
          <div
            className="sweep-beam sweep-beam--right"
            style={{ opacity: effOpacity(0.9), "--sweep-duration": "28s" } as React.CSSProperties}
          />
        </>
      )}
      {effects.includes("flag") && (
        <>
          <div className="flag-band" style={{ opacity: effOpacity(0.9) }} />
          {allow && !calm && <div className="chant-line" style={{ opacity: effOpacity(0.8) }} />}
        </>
      )}
      {effects.includes("pulse") && allow && !calm && (
        <>
          <div className="pulse-ring" style={{ opacity: effOpacity(1) }} />
          <div className="pulse-ring pulse-ring--soft" style={{ opacity: effOpacity(1) }} />
          <div className="pulse-ring pulse-ring--faint" style={{ opacity: effOpacity(1) }} />
        </>
      )}
      {effects.includes("spots") && (
        <>
          <div className="sky-spot sky-spot--left" style={{ opacity: effOpacity(1) }} />
          <div className="sky-spot sky-spot--right" style={{ opacity: effOpacity(1) }} />
        </>
      )}
      {effects.includes("assembly") && <AssemblySilhouette opacity={effOpacity(1)} />}
      {effects.includes("ticks") && allow && !calm && (
        <Ticks density={density} speed={speed} opacity={opacity} sigilMix={sigilMix} />
      )}
      {effects.includes("crowd") && allow && !calm && (
        <Crowd density={density} speed={speed} opacity={opacity} />
      )}
      {grain && (
        <>
          <div className="grain" />
          <div className="grain grain--poster" />
        </>
      )}
    </div>
  );
}

function AssemblySilhouette({ opacity }: { opacity: number }) {
  // People's assembly hall skyline: hall + flag masts + watchtower. Pure SVG, zero JS.
  return (
    <svg
      viewBox="0 0 1440 160"
      preserveAspectRatio="none"
      style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: 140, opacity: opacity * 0.55 }}
    >
      <path
        d="M0,160 L0,128 L70,128 L70,104 L130,104 L130,120 L200,120 L200,88 L260,88 L260,64 L280,64 L280,40 L288,40 L288,64 L310,64 L310,88 L380,88 L380,118 L470,118 L470,92 L560,92 L560,120 L640,120 L700,120 L700,84 L760,84 L760,60 L830,60 L830,44 L900,44 L900,60 L970,60 L970,96 L1050,96 L1050,120 L1140,120 L1140,92 L1210,92 L1210,110 L1290,110 L1290,96 L1360,96 L1360,118 L1440,118 L1440,160 Z"
        fill="#0d0207"
      />
      <rect x="284" y="18" width="2" height="24" fill="#ff0066" opacity="0.85" />
      <rect x="834" y="22" width="2" height="24" fill="#ff8ab5" opacity="0.85" />
      {[
        [215, 100], [575, 104], [775, 72], [985, 72], [1225, 104], [95, 112], [490, 104], [1155, 104],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="5" height="7" fill={i % 3 === 0 ? "#fbe9ef" : "#ff8ab5"} opacity="0.55">
          <animate attributeName="opacity" values="0.55;0.15;0.55" dur={`${2 + (i % 4)}s`} repeatCount="indefinite" />
        </rect>
      ))}
    </svg>
  );
}

/** Ballot-tick sparks: pink dots + white ballot ticks rising. Zero yellow. */
function Ticks({ density, speed, opacity, sigilMix }: { density: number; speed: number; opacity: number; sigilMix: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cfg = useRef({ density, speed, opacity, sigilMix });
  cfg.current = { density, speed, opacity, sigilMix };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    const applySize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1 : 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applySize();

    const mobile = window.innerWidth < 768;
    const count = Math.round((cfg.current.density / 100) * (mobile ? 25 : 60));
    const parts = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 2.2,
      vy: 0.2 + Math.random() * 0.7,
      vx: (Math.random() - 0.5) * 0.3,
      blush: Math.random() < 0.35,
      paper: Math.random() < 0.15,
      tick: Math.random() < sigilMix * 0.5,
      tw: Math.random() * Math.PI * 2,
    }));

    const onResize = () => applySize();
    window.addEventListener("resize", onResize);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const { speed: sp, opacity: op } = cfg.current;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.tw += 0.05 * sp;
        p.y -= p.vy * sp;
        p.x += p.vx * sp + Math.sin(p.tw) * 0.2;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        const a = (0.25 + 0.55 * Math.abs(Math.sin(p.tw))) * op;
        if (p.tick) {
          ctx.font = `${Math.round(p.r * 5)}px sans-serif`;
          ctx.fillStyle = p.paper ? `rgba(251,233,239,${a})` : `rgba(255,179,205,${a})`;
          ctx.fillText("✓", p.x, p.y);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.paper
            ? `rgba(251,233,239,${a})`
            : p.blush
              ? `rgba(255,138,181,${a})`
              : `rgba(255,0,102,${a})`;
          ctx.fill();
        }
      }
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} style={{ position: "absolute", inset: 0 }} />;
}

/** Crowd noise: packed rally mass jostling along the bottom third. */
function Crowd({ density, speed, opacity }: { density: number; speed: number; opacity: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cfg = useRef({ density, speed, opacity });
  cfg.current = { density, speed, opacity };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    const applySize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1 : 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applySize();

    const mobile = window.innerWidth < 768;
    const count = Math.round((cfg.current.density / 100) * (mobile ? 18 : 44));
    const parts = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: h * (0.64 + Math.random() * 0.34),
      baseY: 0,
      r: 1.2 + Math.random() * 2.6,
      ph: Math.random() * Math.PI * 2,
      pink: Math.random() < 0.4,
    })).map((p) => ({ ...p, baseY: p.y }));

    const onResize = () => {
      applySize();
      for (const p of parts) {
        p.baseY = h * (0.64 + Math.random() * 0.34);
        p.y = p.baseY;
      }
    };
    window.addEventListener("resize", onResize);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const { speed: sp, opacity: op } = cfg.current;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.ph += 0.06 * sp;
        p.x += Math.sin(p.ph * 0.7) * 0.35 * sp;
        if (p.x < -6) p.x = w + 6;
        if (p.x > w + 6) p.x = -6;
        p.y = p.baseY + Math.sin(p.ph) * 2.2;
        const a = (0.3 + 0.4 * Math.abs(Math.sin(p.ph))) * op;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.pink ? `rgba(255,0,102,${a})` : `rgba(61,15,31,${Math.min(1, a + 0.25)})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,179,205,${(a * 0.7).toFixed(3)})`;
        ctx.fill();
      }
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} style={{ position: "absolute", inset: 0 }} />;
}
