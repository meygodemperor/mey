"use client";

import { useEffect, useRef } from "react";
import { useMeyCustomize } from "@meygod/core";

/** Motion gate — mirrors the core policy. */
function motionAllowed(motion: string): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (typeof window !== "undefined" && motion === "auto") {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return true;
}

/**
 * Dust — slow-drifting workshop motes on a DPR-capped canvas.
 * Count follows theme.density, drift follows theme.speed, alpha follows theme.opacity.
 */
function Dust({ density, speed, opacity }: { density: number; speed: number; opacity: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const count = Math.max(12, Math.floor(density * 1.2));
    const motes = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.8,
      drift: 0.2 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
    }));

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      const s = Math.max(0.2, speed);
      for (const m of motes) {
        m.y -= (0.00012 * m.drift * s);
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
        const sway = Math.sin(t / 2400 + m.phase) * 0.008;
        const twinkle = 0.35 + 0.3 * Math.sin(t / 900 + m.phase);
        ctx.beginPath();
        ctx.arc((m.x + sway) * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 242, 236, ${(twinkle * opacity).toFixed(3)})`;
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      io.disconnect();
    };
  }, [density, speed, opacity]);

  return (
    <canvas
      ref={ref}
      className="millgrey-dust"
      style={{ opacity: Math.min(1, 0.5 * opacity + 0.2) }}
    />
  );
}

export default function MillgreyBackground() {
  const { theme } = useMeyCustomize();
  const { effects = ["grain", "lamplight"], density, speed, opacity, motion } = theme;
  const allow = motionAllowed(motion);
  const effOpacity = (base: number) => Math.min(1, base * opacity);

  if (effects.includes("still")) return null;

  return (
    <div aria-hidden="true">
      {effects.includes("grain") && <div className="millgrey-grain" />}
      {effects.includes("lamplight") && <div className="millgrey-lamplight" />}
      {effects.includes("woodgrain") && (
        <div className="millgrey-woodgrain" style={{ opacity: effOpacity(1) }} />
      )}
      {effects.includes("vignette") && (
        <div className="millgrey-vignette" style={{ opacity: effOpacity(1) }} />
      )}
      {effects.includes("dust") && allow && (
        <Dust density={density} speed={speed} opacity={opacity} />
      )}
    </div>
  );
}
