"use client";

import { useEffect, useRef } from "react";
import {
  BASE_D,
  EYE_D,
  EYE_T,
  SCLERA_T,
  PUPIL_T,
  PUPIL_CX,
  PUPIL_CY,
  PUPIL_R,
} from "../sigil/vanguard-geometry";

export type MeyVanguardLogoVariant = "full" | "mono-white" | "mono-black";

export interface MeyVanguardEyeProps {
  size?: number;
  /** Fill the container width (aspect-ratio 1). */
  fluid?: boolean;
  /** Motion policy for the whole sigil (float / blink / glow). "auto" respects
   * prefers-reduced-motion. Gaze is separate — see `gaze`. */
  motion?: "auto" | "full" | "off";
  /** Pupil gaze — follow the pointer. Independent of `motion`: a still sigil
   * can still watch. Default true. */
  gaze?: boolean;
  logoVariant?: MeyVanguardLogoVariant;
  /** Apply the mark glow. */
  glow?: boolean;
  blink?: boolean;
  float?: boolean;
  className?: string;
}

function motionAllowed(motion: MeyVanguardEyeProps["motion"]): boolean {
  if (motion === "off") return false;
  if (typeof window !== "undefined" && motion === "auto") {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return true;
}

/**
 * MeyVanguardEye — the pink hammer-and-eye mascot with eye-only motion.
 * Geometry inlined from the abyss master logo.svg. Only the pupil follows the
 * pointer; only the eye blinks. The base stays static.
 */
export default function MeyVanguardEye({
  size = 240,
  fluid = false,
  motion = "auto",
  gaze = true,
  logoVariant = "full",
  glow = true,
  blink = true,
  float = true,
  className,
}: MeyVanguardEyeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const allowMotion = motionAllowed(motion);
  const allowGaze = gaze;

  useEffect(() => {
    if (!allowGaze) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const wrap = wrapRef.current;
        const pupil = pupilRef.current;
        if (!wrap || !pupil) return;
        const r = wrap.getBoundingClientRect();
        const pxPerUnit = r.width / 1024;
        const cx = r.left + PUPIL_CX * pxPerUnit;
        const cy = r.top + PUPIL_CY * pxPerUnit;
        const dx = (e.clientX - cx) / pxPerUnit;
        const dy = (e.clientY - cy) / pxPerUnit;
        const dist = Math.hypot(dx, dy) || 1;
        const max = 22;
        const s = Math.min(1, max / dist);
        pupil.setAttribute(
          "transform",
          `translate(${(dx * s).toFixed(1)},${(dy * s).toFixed(1)})`
        );
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("pointermove", onMove as EventListener, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("pointermove", onMove as EventListener);
      cancelAnimationFrame(raf);
    };
  }, [allowGaze]);

  const baseFill =
    logoVariant === "mono-white" ? "#ffffff" : logoVariant === "mono-black" ? "#0a0a0a" : "var(--color-accent)";
  const eyeFill = logoVariant === "mono-black" ? "#0a0a0a" : "#ffffff";
  const pupilFill = logoVariant === "mono-white" ? "#ffffff" : "#0a0208";

  return (
    <div
      ref={wrapRef}
      className={[allowMotion && float ? "mey-vanguard-float" : "", className ?? ""].filter(Boolean).join(" ") || undefined}
      style={fluid ? { width: "100%", aspectRatio: "1" } : { width: size, height: size }}
      role="img"
      aria-label="MeyVanguard pink hammer-and-eye emblem"
    >
      <svg
        viewBox="0 0 1024 1024"
        width={fluid ? "100%" : size}
        height={fluid ? "100%" : size}
        style={{ filter: allowMotion && glow ? "var(--mark-glow, none)" : "none" }}
      >
        <path d={BASE_D} fill={baseFill} />
        <g transform={EYE_T}>
          <g className={allowMotion && blink ? "mey-vanguard-blink" : undefined}>
            <g transform={SCLERA_T}>
              <circle cx={PUPIL_CX} cy={PUPIL_CY} r={PUPIL_R + 22} fill={eyeFill} />
              <path d={EYE_D} fill={eyeFill} fillRule="evenodd" />
            </g>
            <g transform={PUPIL_T}>
              <g ref={pupilRef} style={{ transition: "transform 0.12s ease-out" }}>
                <circle cx={PUPIL_CX} cy={PUPIL_CY} r={PUPIL_R} fill={pupilFill} />
              </g>
            </g>
          </g>
        </g>
      </svg>
      <style>{`.mey-vanguard-blink { transform-box: fill-box; transform-origin: center; animation: mey-vanguard-blink 5.2s infinite; }
        @keyframes mey-vanguard-blink { 0%, 93%, 100% { transform: scaleY(1); } 95%, 96% { transform: scaleY(0.08); } }
        .mey-vanguard-float { animation: mey-vanguard-float 6s ease-in-out infinite; }
        @keyframes mey-vanguard-float { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-12px) rotate(-1.2deg); } }
        @media (prefers-reduced-motion: reduce) { .mey-vanguard-blink, .mey-vanguard-float { animation: none; } }`}</style>
    </div>
  );
}
