"use client";

import { useEffect, useRef } from "react";
import { cn } from "../cn";
import { RAIN_CHARSET } from "../glyphs";
import { MATRIX_FONT } from "../brand";

export interface MeyMatrixBackgroundProps {
  className?: string;
  children?: React.ReactNode;
  fontSize?: number;
  /** Zoom range on wide screens — each column picks a size in [zoomMin, zoomMax]. */
  zoomMin?: number;
  zoomMax?: number;
  /** Column spacing as a multiple of the glyph width — higher = sparser rain. */
  spacing?: number;
  /** Speed multiplier applied on narrow screens (< 640px) — mobile rain stays calm. */
  mobileSpeedFactor?: number;
  /** Zoom range on narrow screens (< 640px) — smaller glyphs in the hand. */
  mobileZoomMin?: number;
  mobileZoomMax?: number;
  /** Probability per glyph per frame that a character morphs — lower = slower-changing rain. */
  charChangeRate?: number;
  speed?: number;
  color?: string;
  charset?: string;
  glow?: boolean;
}

interface Column {
  x: number;
  y: number;
  speed: number;
  zoom: number;
  chars: string[];
  length: number;
}

const DEFAULT_CHARSET = RAIN_CHARSET;

export function MeyMatrixBackground({
  className,
  children,
  fontSize = 16,
  zoomMin = 2.22,
  zoomMax = 3.33,
  spacing = 1.5,
  speed = 0.4,
  mobileSpeedFactor = 0.55,
  mobileZoomMin = 1.11,
  mobileZoomMax = 2.22,
  charChangeRate = 0.008,
  color = "#ff0606",
  charset = DEFAULT_CHARSET,
  glow = false,
}: MeyMatrixBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = container.getBoundingClientRect();
    let width = rect.width;
    let height = rect.height;
    canvas.width = width;
    canvas.height = height;

    let animationId: number;
    const chars = charset.split("");

    const maxZoom = (w: number) => (w < 640 ? mobileZoomMax : zoomMax);
    const pickZoom = (w: number) => {
      const min = w < 640 ? mobileZoomMin : zoomMin;
      const max = w < 640 ? mobileZoomMax : zoomMax;
      return min + Math.random() * (max - min);
    };
    let columnWidth = fontSize * maxZoom(width) * spacing;
    let columnCount = Math.ceil(width / columnWidth);

    const createColumn = (x: number): Column => ({
      x,
      y: Math.random() * 2 * height - height,
      speed: (0.5 + Math.random() * 0.5) * speed,
      zoom: pickZoom(width),
      chars: Array.from({ length: 25 }, () =>
        chars[Math.floor(Math.random() * chars.length)]
      ),
      length: 15 + Math.floor(Math.random() * 15),
    });

    let columns: Column[] = Array.from({ length: columnCount }, (_, i) =>
      createColumn(i * columnWidth)
    );

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width;
      canvas.height = height;
      columnWidth = fontSize * maxZoom(width) * spacing;
      columnCount = Math.ceil(width / columnWidth);
      buildGlows();

      while (columns.length < columnCount) {
        columns.push(createColumn(columns.length * columnWidth));
      }
      columns = columns.slice(0, columnCount);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    interface GlowOrb {
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      margin: number;
      opacity: number;
      targetOpacity: number;
    }

    let orbs: GlowOrb[] = [];

    const buildGlows = () => {
      orbs = [];
      if (!glow) return;
      const min = Math.min(width, height);
      for (let i = 0; i < 5; i++) {
        const r = min * (0.3 + Math.random() * 0.55);
        const speed = min * (0.0006 + Math.random() * 0.0018);
        const dirX = Math.random() < 0.5 ? -1 : 1;
        const dirY = Math.random() < 0.5 ? -1 : 1;
        const opacity = 0.05 + Math.random() * 0.05;
        const margin = min * (0.5 + Math.random());
        orbs.push({
          x: -margin + Math.random() * (width + 2 * margin),
          y: -margin + Math.random() * (height + 2 * margin),
          r,
          vx: dirX * speed,
          vy: dirY * speed * (height / width),
          margin,
          opacity,
          targetOpacity: opacity,
        });
      }
    };
    buildGlows();

    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result
        ? {
            r: Number.parseInt(result[1], 16),
            g: Number.parseInt(result[2], 16),
            b: Number.parseInt(result[3], 16),
          }
        : { r: 255, g: 6, b: 6 };
    };

    const rgb = hexToRgb(color);

    // Motion gate: honor the OS preference — render a single static frame when
  // reduced motion is requested (no rAF loop, no drifting orbs).
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const animate = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
      ctx.fillRect(0, 0, width, height);

      if (glow) {
        ctx.shadowBlur = 0;
        for (const orb of orbs) {
          orb.x += orb.vx;
          orb.y += orb.vy;
          const vis = 0.65 * orb.r;
          if (orb.x < -vis) {
            orb.x = -vis;
            orb.vx = Math.abs(orb.vx);
          } else if (orb.x > width + vis) {
            orb.x = width + vis;
            orb.vx = -Math.abs(orb.vx);
          }
          if (orb.y < -vis) {
            orb.y = -vis;
            orb.vy = Math.abs(orb.vy);
          } else if (orb.y > height + vis) {
            orb.y = height + vis;
            orb.vy = -Math.abs(orb.vy);
          }
          if (orb.x < -orb.margin) {
            orb.x = -orb.margin;
            orb.vx = Math.abs(orb.vx);
          } else if (orb.x > width + orb.margin) {
            orb.x = width + orb.margin;
            orb.vx = -Math.abs(orb.vx);
          }
          if (orb.y < -orb.margin) {
            orb.y = -orb.margin;
            orb.vy = Math.abs(orb.vy);
          } else if (orb.y > height + orb.margin) {
            orb.y = height + orb.margin;
            orb.vy = -Math.abs(orb.vy);
          }

          if (Math.random() < 0.01) {
            orb.targetOpacity = 0.05 + Math.random() * 0.05;
          }
          orb.opacity += (orb.targetOpacity - orb.opacity) * 0.01;

          const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
          g.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${orb.opacity})`);
          g.addColorStop(0.5, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${orb.opacity * 0.35})`);
          g.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(orb.x - orb.r, orb.y - orb.r, orb.r * 2, orb.r * 2);
        }
      }

      const speedFactor = width < 640 ? mobileSpeedFactor : 1;

      for (const column of columns) {
        const colFont = fontSize * column.zoom;
        column.y += column.speed * colFont * 0.5 * speedFactor;
        ctx.font = `${colFont}px ${MATRIX_FONT}`;

        for (let i = 0; i < column.length; i++) {
          const charY = column.y - i * colFont;

          if (charY < -colFont || charY > height + colFont) continue;

          const opacity = i === 0 ? 1 : Math.max(0, 1 - i / column.length);

          if (i === 0) {
            ctx.fillStyle = `rgba(${Math.min(255, rgb.r + 150)}, ${Math.min(255, rgb.g + 150)}, ${Math.min(255, rgb.b + 150)}, ${opacity})`;
            ctx.shadowColor = color;
            ctx.shadowBlur = 10;
          } else {
            ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity * 0.5})`;
            ctx.shadowBlur = 0;
          }

          if (Math.random() < charChangeRate) {
            column.chars[i % column.chars.length] =
              chars[Math.floor(Math.random() * chars.length)];
          }

          ctx.fillText(
            column.chars[i % column.chars.length],
            column.x,
            charY
          );
        }

        ctx.shadowBlur = 0;

        if (column.y - column.length * colFont > height) {
          column.y = Math.random() * -height * 0.5;
          column.speed = (0.5 + Math.random() * 0.5) * speed;
          column.zoom = pickZoom(width);
          column.length = 15 + Math.floor(Math.random() * 15);
        }
      }

      animationId = requestAnimationFrame(animate);
    };

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    document.fonts
      .load(`${fontSize * maxZoom(width)}px ${MATRIX_FONT}`)
      .catch(() => {})
      .finally(() => {
        if (prefersReduced) {
          // One painted frame, then stop.
          animate();
          cancelAnimationFrame(animationId);
        } else {
          animationId = requestAnimationFrame(animate);
        }
      });

    return () => {
      cancelAnimationFrame(animationId);
      ro.disconnect();
    };
  }, [fontSize, zoomMin, zoomMax, spacing, speed, mobileSpeedFactor, mobileZoomMin, mobileZoomMax, charChangeRate, color, charset, glow]);

  return (
    <div
      ref={containerRef}
      className={cn("fixed inset-0 overflow-y-auto overflow-x-hidden bg-black", className)}
    >
      <canvas
        ref={canvasRef}
        className="fixed inset-0 h-full w-full pointer-events-none"
      />

      {children && (
        <div className="relative z-10 min-h-full w-full">{children}</div>
      )}
    </div>
  );
}
