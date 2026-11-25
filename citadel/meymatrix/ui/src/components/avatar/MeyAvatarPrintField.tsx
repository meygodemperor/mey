"use client";

import { useEffect, useRef } from "react";

/** Letterpress Rain + Kirby Crackle on one shared canvas — the MeyAvatar print
 * register. Sparse falling type fragments and pulsing energy-dot clusters,
 * crisp at device pixels, frozen to a static print state when motion is off.
 * Transplanted from `meygod/core/components/landing/MeyPrintField`. */
const PRESS_GLYPHS = ["!", "?", "★", "—", "•", "POW", "THWIP", "ZOOM"];

interface PressDrop {
  x: number;
  y: number;
  speed: number;
  ch: string;
  size: number;
  red: boolean;
  wobble: number;
}

interface CrackleDot {
  x: number;
  y: number;
  r: number;
  phase: number;
  red: boolean;
}

export interface MeyAvatarPrintFieldProps {
  bg: string;
  accent: string;
  ink?: string;
  speed: number;
  opacity: number;
  /** 0-100. */
  density: number;
  letterpress?: boolean;
  kirby?: boolean;
}

export default function MeyAvatarPrintField({
  bg,
  accent,
  ink = "#1a0b0b",
  speed,
  opacity,
  density,
  letterpress = true,
  kirby = true,
}: MeyAvatarPrintFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = container.getBoundingClientRect();
    let width = Math.max(1, rect.width);
    let height = Math.max(1, rect.height);
    const fit = () => {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();

    const live = speed > 0;
    const mobile = width < 640;
    const hexToRgb = (hex: string) => {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return m
        ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) }
        : { r: 26, g: 11, b: 11 };
    };
    const red = hexToRgb(accent);
    const inkRgb = hexToRgb(ink);
    const bgM = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(bg);
    const bgRgb = bgM
      ? `${parseInt(bgM[1], 16)}, ${parseInt(bgM[2], 16)}, ${parseInt(bgM[3], 16)}`
      : "250, 248, 246";

    // Letterpress: sparse type fragments, ~1/10th of matrix density.
    const dropCount = letterpress
      ? Math.min(mobile ? 12 : 24, Math.max(6, Math.round((density / 100) * (mobile ? 12 : 24))))
      : 0;
    const mkDrop = (): PressDrop => ({
      x: Math.random() * width,
      y: Math.random() * height,
      speed: (0.4 + Math.random() * 0.8) * speed,
      ch: PRESS_GLYPHS[Math.floor(Math.random() * PRESS_GLYPHS.length)],
      size: 13 + Math.random() * 14,
      red: Math.random() < 0.22,
      wobble: Math.random() * Math.PI * 2,
    });
    const drops: PressDrop[] = Array.from({ length: dropCount }, () => ({
      ...mkDrop(),
      y: Math.random() * height,
    }));

    // Kirby: static-position clusters, alpha + radius pulse only.
    const clusterCount = kirby ? 7 + Math.round((density / 100) * 5) : 0;
    const dots: CrackleDot[] = [];
    for (let c = 0; c < clusterCount; c++) {
      const cx = Math.random() * width;
      const cy = Math.random() * height;
      const n = 5 + Math.floor(Math.random() * 8);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = 8 + Math.random() * 42;
        dots.push({
          x: cx + Math.cos(a) * d,
          y: cy + Math.sin(a) * d,
          r: 1.5 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          red: Math.random() < 0.3,
        });
      }
    }

    let raf = 0;
    const t0 = performance.now();

    const paint = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      if (kirby) {
        for (const d of dots) {
          const pulse = live ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + d.phase)) : 0.4;
          const c = d.red ? red : inkRgb;
          ctx.fillStyle = `rgba(${c.r},${c.g},${c.b},${(pulse * opacity).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (letterpress) {
        for (const p of drops) {
          if (live) {
            p.y += p.speed * 22 * 0.016;
            p.wobble += 0.01;
            if (p.y > height + 30) Object.assign(p, mkDrop(), { y: -30 });
          }
          const x = p.x + (live ? Math.sin(p.wobble) * 6 : 0);
          const c = p.red ? red : inkRgb;
          ctx.font = `700 ${p.size}px "Chakra Petch", monospace`;
          ctx.fillStyle = `rgba(${c.r},${c.g},${c.b},${(0.5 * opacity).toFixed(3)})`;
          ctx.fillText(p.ch, x, p.y);
        }
      }
    };

    if (!live) {
      paint(t0); // static print state
      return;
    }

    const frame = (now: number) => {
      paint(now);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const ro = new ResizeObserver(() => {
      const r = container.getBoundingClientRect();
      width = Math.max(1, r.width);
      height = Math.max(1, r.height);
      fit();
    });
    ro.observe(container);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [bg, accent, ink, speed, opacity, density, letterpress, kirby]);

  return (
    <div ref={containerRef} className="mey-avatar-print">
      <canvas ref={canvasRef} />
    </div>
  );
}
