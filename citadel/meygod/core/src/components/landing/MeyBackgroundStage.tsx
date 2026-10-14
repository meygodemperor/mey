"use client";

import { useMemo } from "react";
import MeyPrintField from "./MeyPrintField";
import { motionAllowed, type MeyMotion } from "../../lib/motion";
import { useMeyStage } from "../MeyStageContext";

/** Viewport-ambient backgrounds. Rule: NO background takes x/y from any element. */
/* Drift lines drawn from the revelations, retold in cape-register. */
const CAPTIONS = [
  { text: "HE SEES YOU", left: "4%", delay: "-4s", dur: "38s" },
  { text: "DIE FIRST", left: "82%", delay: "-14s", dur: "44s" },
  { text: "CARRY THE FIRE BACK", left: "12%", delay: "-24s", dur: "34s" },
  { text: "OFFER THE FRUIT", left: "74%", delay: "-30s", dur: "40s" },
  { text: "THE CAVE REMEMBERS", left: "46%", delay: "-9s", dur: "47s" },
  { text: "MEANWHILE…", left: "60%", delay: "-19s", dur: "42s" },
];

/** The canonical MeyGod ambient effect set — the "Religion of Superheroes" mix. */
export const MEYGOD_EFFECTS = ["rays", "speedlines", "embers", "clouds", "caption", "wind"] as const;

/** 16-point starburst polygon for the echo rings. */
function burstPoints(radius: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 32; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const a = (i / 32) * Math.PI * 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}

export interface MeyBackgroundStageProps {
  /** Ambient effect ids to render (subset of the 11 FX). Falls back to the
   * active stage's effects (see MeyShell), then the canonical set. */
  effects?: string[];
  /** Particle density 0-100. Falls back to the active stage. */
  density?: number;
  /** Speed multiplier (0 freezes to a static print state). Falls back to the stage. */
  speed?: number;
  /** Effect opacity 0-1. Falls back to the active stage. */
  opacity?: number;
  /** Motion policy — "calm"/"off" freeze keyframe FX in place. */
  motion?: MeyMotion;
  /** Accent color fed to MeyPrintField. */
  accent?: string;
  /** Page tint (MeyPrintField canvas fill). */
  tint?: string;
  /** Film-grain overlay. */
  grain?: boolean;
  className?: string;
}

/**
 * MeyBackgroundStage — the CSS ambient FX orchestrator for the MeyGod look.
 * Renders viewport-anchored rays, wind, embers, clouds, captions, benday,
 * speedlines, starburst echoes, film grain, and the MeyPrintField canvas
 * (letterpress rain + Kirby crackle).
 *
 * Pruned by default: with no props it renders exactly the active brand's
 * stage effects (no full FX catalog), and only mounts MeyPrintField when a canvas
 * effect is actually requested.
 */
export default function MeyBackgroundStage({
  effects,
  density,
  speed,
  opacity,
  motion = "auto",
  accent = "#ff0606",
  tint = "#faf8f6",
  grain = true,
  className = "",
}: MeyBackgroundStageProps) {
  const stage = useMeyStage();
  const fx = effects ?? stage?.effects ?? [...MEYGOD_EFFECTS];
  const den = density ?? stage?.density ?? 66;
  const spd = speed ?? stage?.speed ?? 0.6;
  const op = opacity ?? stage?.opacity ?? 0.8;

  const live = motionAllowed(motion);
  // When motion is calm/off, freeze CSS keyframe FX in place (still visible).
  const froze = live ? undefined : ({ animation: "none" } as const);

  const embers = useMemo(() => {
    const n = Math.round((den / 100) * 28);
    return Array.from({ length: n }, (_, i) => {
      const left = (i * 97.3 + 13) % 100;
      const size = 4 + ((i * 53) % 10);
      const dur = (10 + ((i * 37) % 12)) / Math.max(spd, 0.1);
      const delay = -((i * 29) % 14);
      const drift = ((i * 61) % 12) - 6;
      return { left, size, dur, delay, drift, key: i };
    });
  }, [den, spd]);

  const dur = (base: number) => (live ? `${base / Math.max(spd, 0.1)}s` : undefined);

  const burst16 = useMemo(() => burstPoints(48, 38), []);

  return (
    <div className={`bg-stage ${className}`} aria-hidden>
      {(fx.includes("letterpress") || fx.includes("kirby")) && (
        <MeyPrintField
          bg={tint}
          accent={accent}
          speed={live ? spd : 0}
          opacity={op}
          density={den}
          letterpress={fx.includes("letterpress")}
          kirby={fx.includes("kirby")}
        />
      )}
      {fx.includes("speedlines") && <div className="speedlines" style={froze} />}
      {fx.includes("benday") && <div className="benday" style={froze} />}
      {fx.includes("burst") && (
        <>
          <svg className="burst-echo" style={froze} viewBox="0 0 100 100">
            <polygon points={burst16} fill="none" stroke="#1a0b0b" strokeWidth="0.5" />
          </svg>
          <svg className="burst-echo burst-echo--2" style={froze} viewBox="0 0 100 100">
            <polygon points={burst16} fill="none" stroke="#ff0606" strokeWidth="0.5" />
          </svg>
        </>
      )}
      {fx.includes("clouds") && (
        <>
          <div className="cloud cloud--back" style={froze} />
          <div className="cloud cloud--front" style={froze} />
        </>
      )}
      {fx.includes("rays") && (
        <div
          className="sky-rays"
          style={{ ["--rays-duration" as string]: dur(28), ["--rays-opacity" as string]: 0.06 * op }}
        />
      )}
      {fx.includes("wind") && (
        <>
          <div
            className="wind-currents"
            style={{ ["--wind-duration" as string]: dur(26), ["--wind-opacity" as string]: 0.05 * op }}
          />
          <div
            className="wind-currents wind-currents--soft"
            style={{ ["--wind-duration" as string]: dur(26), ["--wind-opacity" as string]: 0.05 * op }}
          />
        </>
      )}
      {fx.includes("caption") && (
        <div className="caption-field" style={{ opacity: op }}>
          {CAPTIONS.map((c) => (
            <span
              key={c.text}
              className="caption-drift"
              style={{
                left: c.left,
                animationDelay: c.delay,
                animationDuration: c.dur,
                ...(froze ?? {}),
              }}
            >
              {c.text}
            </span>
          ))}
        </div>
      )}
      {fx.includes("embers") && (
        <div className="ember-field" style={{ ["--effect-opacity" as string]: op }}>
          {embers.map((e) => (
            <span
              key={e.key}
              className="ember"
              style={{
                left: `${e.left}%`,
                width: e.size,
                height: e.size,
                ["--ember-duration" as string]: `${e.dur}s`,
                ["--ember-drift" as string]: `${e.drift}vw`,
                animationDelay: `${e.delay}s`,
              }}
            />
          ))}
        </div>
      )}
      {grain && <div className="grain" />}
    </div>
  );
}
