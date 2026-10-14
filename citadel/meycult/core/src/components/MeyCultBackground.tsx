"use client";

import { useEffect, useRef } from "react";
import { useMeyCustomize } from "@meygod/core";
import "../../styles/background.css";
import MeyCornerGlow from "./MeyCornerGlow";

/* ------------------------------------------------------------------ */
/* Ground-up ambient stage.                                            */
/*                                                                     */
/* The stage is viewport-locked (see .meycult-stage): every canvas is  */
/* viewport-sized, never document-sized. A 1440x900 viewport at the   */
/* caps below costs ~15MB of bitmaps; the old full-document stage at  */
/* 1440x4328 cost 200MB+ and repainted all of it every frame — more   */
/* than real GPUs composite smoothly. Brick size is unaffected: 88px   */
/* courses are viewport-independent by design.                         */
/* ------------------------------------------------------------------ */

/** Device-pixel caps. Wall bakes once (sharp); FX repaint every frame. */
const WALL_DPR_CAP = 1.5;
const FX_DPR_CAP = 1.0;
/** Sustained frame cost above this halves the FX particle budget. */
const FX_FRAME_BUDGET_MS = 40;

function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Shared rAF canvas loop: DPR cap, resize, hidden-tab + offscreen pause. */
function useMeyCanvas(
  ref: React.RefObject<HTMLCanvasElement | null>,
  render: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void,
  active: boolean,
  dprCap: number = FX_DPR_CAP,
) {
  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    if (!canvas || reducedMotion()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      const rect = canvas.getBoundingClientRect();
      // Never collapse a good painting for an empty rect (layout thrash
      // mid-mount would otherwise wipe the bitmap to 1x1).
      if (!rect.width || !rect.height) return;
      w = Math.max(1, Math.floor(rect.width * dpr));
      h = Math.max(1, Math.floor(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    const ro = new ResizeObserver(resize);
    const parent = canvas.parentElement;
    if (parent) ro.observe(parent);
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(canvas);
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      render(ctx, w, h, t);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
}

function motionOn(motion: string): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (motion === "auto") return !reducedMotion();
  return true;
}

export interface MeyFxProps {
  density?: number;
  speed?: number;
  opacity?: number;
  z?: number;
}

/* ------------------------------------------------------------------ */
/* Ash flow — one canvas, one loop, one pass. Glyphs used to rise here;  */
/* they were removed (glyphs live on cards, tablets and dividers now).   */
/* ------------------------------------------------------------------ */

interface AshPart {
  x: number;
  y: number;
  life: number;
}

function FxCanvas({
  density = 66,
  speed = 0.7,
  opacity = 0.85,
  z = 2,
  ash = true,
}: MeyFxProps & { ash?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ashParts = useRef<AshPart[]>(
    Array.from({ length: 220 }, () => ({
      x: Math.random(),
      y: Math.random(),
      life: 100 + Math.random() * 200,
    })),
  );
  // Adaptive degradation: sustained over-budget frames halve the particle
  // budget (floor 25%) instead of letting the compositor spiral.
  const degrade = useRef(1);
  const slowFrames = useRef(0);
  const ema = useRef(16);
  useMeyCanvas(
    ref,
    (ctx, w, h, t) => {
      const f0 = performance.now();
      const budget = degrade.current;

      /* --- pass 1: ash flow-field (fade previous frame, then streaks) --- */
      const ashN =
        ash === false
          ? 0
          : Math.floor((density / 100) * ashParts.current.length * budget);
      if (ashN > 0) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "rgba(0,0,0,0.08)";
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
        const az = t * 0.0001 * (0.3 + speed);
        ctx.globalAlpha = 0.25 * opacity;
        ctx.strokeStyle = "#FFE600";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < ashN; i++) {
          const p = ashParts.current[i];
          const px = p.x * w;
          const py = p.y * h;
          const ang =
            (Math.sin(px * 0.002 + az * 7) + Math.cos(py * 0.002 - az * 5)) * Math.PI;
          const nx = px + Math.cos(ang) * 2;
          const ny = py + Math.sin(ang) * 2;
          ctx.moveTo(px, py);
          ctx.lineTo(nx, ny);
          p.x = (nx / w + 1) % 1;
          p.y = (ny / h + 1) % 1;
          if (--p.life <= 0) {
            p.x = Math.random();
            p.y = Math.random();
            p.life = 200;
          }
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.globalAlpha = 1;
      void t;

      /* --- adaptive budget --- */
      const dt = performance.now() - f0;
      ema.current = ema.current * 0.9 + dt * 0.1;
      if (ema.current > FX_FRAME_BUDGET_MS) {
        if (++slowFrames.current >= 30) {
          degrade.current = Math.max(0.25, degrade.current * 0.5);
          slowFrames.current = 0;
        }
      } else {
        slowFrames.current = 0;
      }
    },
    true,
    FX_DPR_CAP,
  );
  return <canvas ref={ref} className="mey-bg-canvas" style={{ zIndex: z }} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Pyramid wall — baked dark-stone texture. The bitmap only ever       */
/* transitions blank→painted, never painted→blank: every bake renders  */
/* fully offscreen, the frame is validated for content, and only then  */
/* is the live canvas assigned exactly once (assignment itself is the  */
/* wipe — there is no second touch). Running-bond courses, top-lit     */
/* bevels, per-block tonal jitter, speckle noise, baked vignette.      */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function WallCanvas({ z = 0 }: MeyFxProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    console.log("[meycult-bg] WallCanvas mounted");
    const canvas = ref.current;
    if (!canvas || reducedMotion()) {
      console.log("[meycult-bg] WallCanvas skip", {
        hasCanvas: !!canvas,
        reducedMotion: reducedMotion(),
      });
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let painted = false;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const bake = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, WALL_DPR_CAP);
      const rect = canvas.getBoundingClientRect();
      // Never wipe a good painting for an empty rect — setting
      // canvas.width clears the bitmap, so skip until layout exists.
      if (!rect.width || !rect.height) {
        console.log("[meycult-bg] bake skipped: 0-rect", {
          w: rect.width,
          h: rect.height,
          painted,
        });
        return;
      }
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const c = off.getContext("2d");
      if (!c) return;
      const rand = mulberry32((w * 73856093) ^ (h * 19349663));
      // base: near-black warm basalt
      c.fillStyle = "#0e0b06";
      c.fillRect(0, 0, w, h);
      // courses of small blocks, running bond — fixed 88 CSS px course
      // height (not viewport- or page-derived), so bricks read the same
      // size on every display. Block width capped at course height:
      // more blocks on wide screens, never slabs.
      const bh = 88 * dpr;
      const rowCount = Math.ceil(h / bh);
      const MAX_BLOCK_RATIO = 1.0;
      for (let r = 0; r < rowCount; r++) {
        const y = r * bh;
        const rawBlocks = 5 + ((r * 7) % 4);
        const bw = Math.min(w / rawBlocks, bh * MAX_BLOCK_RATIO);
        const span = bw * Math.ceil(w / bw);
        const x0 = (w - span) / 2;
        const bond = r % 2 === 0 ? 0 : -bw / 2;
        for (let x = x0 + bond; x < w; x += bw) {
          const tone = (rand() - 0.5) * 14;
          const base = 14 + tone;
          // block body: subtle vertical falloff, lighter crown
          const g = c.createLinearGradient(0, y, 0, y + bh);
          g.addColorStop(0, `rgb(${base + 9},${base + 1},${Math.max(0, base - 9)})`);
          g.addColorStop(0.12, `rgb(${base + 4},${base - 2},${Math.max(0, base - 10)})`);
          g.addColorStop(1, `rgb(${Math.max(0, base - 6)},${Math.max(0, base - 9)},${Math.max(0, base - 13)})`);
          c.fillStyle = g;
          c.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
          // top bevel catches the cult light
          c.fillStyle = "rgba(255,230,0,0.055)";
          c.fillRect(x + 1.5, y + 1.5, bw - 3, Math.max(1, dpr));
          c.fillStyle = "rgba(255,255,255,0.03)";
          c.fillRect(x + 1.5, y + 1.5 + dpr, bw - 3, Math.max(1, dpr * 0.5));
          // foot shadow
          c.fillStyle = "rgba(0,0,0,0.55)";
          c.fillRect(x + 1.5, y + bh - 1.5 - dpr * 1.5, bw - 3, dpr * 1.5);
          // occasional stained block
          if (rand() < 0.18) {
            c.fillStyle = `rgba(0,0,0,${0.12 + rand() * 0.18})`;
            c.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
          }
        }
      }
      // mortar shadow grid
      c.fillStyle = "rgba(0,0,0,0.8)";
      for (let r = 0; r <= rowCount; r++) c.fillRect(0, r * bh - 1, w, 2);
      // speckle noise
      const specks = Math.floor((w * h) / 900);
      for (let i = 0; i < specks; i++) {
        const sx = rand() * w;
        const sy = rand() * h;
        c.fillStyle = rand() < 0.12 ? "rgba(255,230,0,0.05)" : "rgba(0,0,0,0.35)";
        c.fillRect(sx, sy, dpr, dpr);
      }
      // baked vignette
      const v = c.createRadialGradient(
        w / 2, h / 2, Math.min(w, h) * 0.35,
        w / 2, h / 2, Math.max(w, h) * 0.75,
      );
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.55)");
      c.fillStyle = v;
      c.fillRect(0, 0, w, h);
      // Commit: the ONLY touch of the live canvas is this single
      // assignment + blit, inside try/catch. Same-task 2D ops don't fail
      // silently, so success is tracked in JS state — no readback (which
      // Brave's fingerprinting farbling would perturb anyway, plus a ~25MB
      // getImageData per bake is pure waste).
      try {
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.drawImage(off, 0, 0);
        painted = true;
        console.log("[meycult-bg] wall painted", { w, h });
      } catch {
        /* keep current painting (or base coat) */
      }
    };
    // Single-shot observer: after the first validated paint the wall is
    // permanent — disconnect so layout settles can't even attempt a wipe.
    // Re-armed explicitly below (resize settle, tab return, document load).
    // With the viewport-locked stage, parent resizes mean viewport changes.
    const ro = new ResizeObserver(() => {
      if (painted) return;
      bake();
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    bake();
    const rearm = () => {
      painted = false;
      bake();
    };
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rearm, 300);
    };
    window.addEventListener("resize", onResize);
    // Re-bake when the document settles and when returning to the tab:
    // browsers may drop canvas backing stores while hidden, and only a
    // re-bake restores a bake-once layer (the loop repaints itself).
    window.addEventListener("load", rearm);
    const onVis = () => {
      if (!document.hidden) rearm();
    };
    document.addEventListener("visibilitychange", onVis);
    // Idle retry: covers mounts where layout wasn't ready yet (0-rect
    // skips) without polling forever — one attempt, then silence.
    idleTimer = setTimeout(() => {
      if (!painted) bake();
    }, 1500);
    return () => {
      console.log("[meycult-bg] WallCanvas unmounted — canvas bitmap dies with it");
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", rearm);
      document.removeEventListener("visibilitychange", onVis);
      if (resizeTimer) clearTimeout(resizeTimer);
      if (idleTimer) clearTimeout(idleTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <canvas
      ref={ref}
      className="mey-bg-canvas"
      // Fully opaque, always: the six corner glows pulse underneath this
      // layer, and any translucency here lets them throb straight through
      // the bricks (the "fade in then out"). Opacity stays a prop for API
      // shape but is intentionally not applied.
      style={{ opacity: 1, zIndex: z }}
      aria-hidden="true"
    />
  );
}

/* ------------------------------------------------------------------ */
/* CSS layers — veil, breath, grain                                    */
/* ------------------------------------------------------------------ */

function VeilFog({ opacity = 0.8, z = 1 }: MeyFxProps) {
  return (
    <div className="mey-veil" style={{ opacity, zIndex: z }} aria-hidden="true">
      <i />
      <i />
    </div>
  );
}

function BreathVignette({ z = 4 }: MeyFxProps) {
  return <div className="mey-breath" style={{ zIndex: z }} aria-hidden="true" />;
}

function GrainVeil() {
  return <div className="mey-grain" aria-hidden="true" />;
}

/**
 * MeyCultBackground — the `Background` override for the meycult brand.
 * Corner glow + pyramid wall, veil fog, ash flow and breath vignette,
 * gated by the customize-engine effect list.
 */
export default function MeyCultBackground() {
  const { theme } = useMeyCustomize();
  const effects = theme.effects ?? [];
  const density = theme.density ?? 66;
  const speed = theme.speed ?? 0.7;
  const opacity = theme.opacity ?? 0.85;
  const animated = motionOn(theme.motion ?? "auto");
  const fx = { density, speed, opacity };
  console.log("[meycult-bg] render", { effects, motion: theme.motion, animated });

  return (
    <div
      className="meycult-stage pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      <MeyCornerGlow />
      {effects.includes("wall") && <WallCanvas />}
      {effects.includes("veil") && <VeilFog opacity={opacity} />}
      {animated && effects.includes("ash") && (
        <FxCanvas {...fx} ash={effects.includes("ash")} />
      )}
      {effects.includes("breath") && <BreathVignette />}
      {theme.grain && <GrainVeil />}
    </div>
  );
}
