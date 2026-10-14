"use client";

import type { CSSProperties, ReactNode } from "react";
import { useMeyCustomize } from "@meygod/core";
import { cn } from "@meygod/core";

/**
 * Motion gate — mirrors the core policy.
 */
function motionAllowed(motion: string): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (typeof window !== "undefined" && motion === "auto") {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return true;
}

export interface MeyVanguardPaperProps {
  /** Effect ids to render. Defaults to the live theme's effects. */
  effects?: string[];
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/**
 * MeyVanguardPaper — the MeyVanguard ambient stage, contained to a sheet.
 *
 * The same CSS-only rally layers as `MeyVanguardBackground` (march pinstripes,
 * searchlight sweeps, ember-dawn horizon, glow pockets, assembly silhouette,
 * grain) but `absolute inset-0` inside a `relative overflow-hidden` wrapper —
 * so an A4 page can BE the stage. Canvas particle layers (ticks/crowd) are
 * deliberately excluded: canvas does not print reliably.
 *
 * Screen: layers animate. Print: frozen first frame in full color (see
 * `styles/paper.css` — `print-color-adjust: exact`).
 */
export default function MeyVanguardPaper({ effects, className, style, children }: MeyVanguardPaperProps) {
  let themeEffects: string[] = ["march", "sweep", "horizon", "spots", "assembly"];
  let density = 66;
  let speed = 0.7;
  let opacity = 0.85;
  let motion = "auto";
  let grain = true;
  try {
    const { theme } = useMeyCustomize();
    themeEffects = theme.effects;
    density = theme.density;
    speed = theme.speed;
    opacity = theme.opacity;
    motion = theme.motion;
    grain = theme.grain;
  } catch {
    /* standalone — fall back to canonical defaults */
  }

  const eff = effects ?? themeEffects;
  const allow = motionAllowed(motion);
  void density;
  const effOpacity = (base: number) => Math.min(1, base * opacity);

  return (
    <div className={cn("mey-paper", className)} style={style} aria-hidden={children ? true : undefined}>
      {(eff.includes("horizon") || eff.includes("march")) && (
        <div className="horizon-glow" style={{ opacity: effOpacity(1) }} />
      )}
      {eff.includes("march") && allow && (
        <div
          className="march-lines"
          style={
            {
              opacity: effOpacity(1),
              "--march-duration": `${18 / Math.max(0.2, speed)}s`,
              "--march-opacity": 0.1 * opacity,
            } as CSSProperties
          }
        />
      )}
      {eff.includes("sweep") && allow && (
        <>
          <div className="sweep-beam sweep-beam--left" style={{ opacity: effOpacity(1), "--sweep-duration": "24s" } as CSSProperties} />
          <div className="sweep-beam sweep-beam--right" style={{ opacity: effOpacity(0.9), "--sweep-duration": "28s" } as CSSProperties} />
        </>
      )}
      {eff.includes("flag") && (
        <>
          <div className="flag-band" style={{ opacity: effOpacity(0.9) }} />
          {allow && <div className="chant-line" style={{ opacity: effOpacity(0.8) }} />}
        </>
      )}
      {eff.includes("spots") && (
        <>
          <div className="sky-spot sky-spot--left" style={{ opacity: effOpacity(1) }} />
          <div className="sky-spot sky-spot--right" style={{ opacity: effOpacity(1) }} />
        </>
      )}
      {eff.includes("assembly") && (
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
        </svg>
      )}
      {grain && (
        <>
          <div className="grain" />
          <div className="grain grain--poster" />
        </>
      )}
      <div className="paper-embers" aria-hidden="true">
        <i />
        <i />
      </div>
      {children}
    </div>
  );
}
