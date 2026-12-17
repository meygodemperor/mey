"use client";

import { useMemo } from "react";
import { useMeyCustomizeOptional } from "../../customize/MeyCustomizeProvider";
import type { MeyBackgroundImplProps } from "../../background/MeyBackground";
import { useMotionOn } from "../../background/motion";
import { elementAccent, themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import MeyAvatarPrintField from "./MeyAvatarPrintField";
import "../../background/background.css";
import "./avatar.css";

/* Sun's MeyBackground re-build, in the MeyAvatar comic-print voice. Transplanted
 * from `meygod/ascension` via `meygod/core/components/landing/MeyBackgroundStage`.
 * Rule: NO background takes x/y from any element — viewport coords only. */

/** Drift lines drawn from the revelations, retold in cape-register. */
const CAPTIONS = [
  { text: "HE SEES YOU", left: "4%", delay: "-4s", dur: "38s" },
  { text: "DIE FIRST", left: "82%", delay: "-14s", dur: "44s" },
  { text: "CARRY THE FIRE BACK", left: "12%", delay: "-24s", dur: "34s" },
  { text: "OFFER THE FRUIT", left: "74%", delay: "-30s", dur: "40s" },
  { text: "THE CAVE REMEMBERS", left: "46%", delay: "-9s", dur: "47s" },
  { text: "MEANWHILE…", left: "60%", delay: "-19s", dur: "42s" },
];

/** The canonical MeyAvatar ambient mix — the "Spirituality of Superheroes" set. */
export const SUN_BACKGROUND_EFFECTS = [
  "rays",
  "speedlines",
  "embers",
  "clouds",
  "caption",
  "wind",
] as const;

/** Sun's porcelain page tint — the MeyPrintField canvas fill. */
const SUN_TINT = "#faf8f6";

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

/**
 * MeyAvatarBackground — avatar's `MeyBackground` re-build.
 *
 * Renders viewport-anchored rays, wind, embers, clouds, captions, benday,
 * speedlines, starburst echoes, film grain, and (on demand) the MeyAvatarPrintField
 * canvas with letterpress rain + Kirby crackle. Reads the customize engine when
 * one is mounted; otherwise renders the canonical MeyAvatar mix standalone.
 */
export default function MeyAvatarBackground({ element, contained, layers, fxExclude, className, style }: MeyBackgroundImplProps) {
  /* The stage follows the ambient mode (like the generic fallback):
   * sun is dual-mode via its flare dark bag, and a hardcoded light
   * token set would paint the paper ground over a dark-mode page. */
  const { mode, packId } = useMeyMode();
  const theme = useMeyCustomizeOptional()?.theme;
  const fx: string[] = (theme?.effects ?? [...SUN_BACKGROUND_EFFECTS]).filter((e) => !fxExclude?.includes(e));
  const den = theme?.density ?? 66;
  const spd = theme?.speed ?? 0.6;
  const op = theme?.opacity ?? 0.8;
  const accent = theme?.accent ?? elementAccent(element);
  const grain = theme?.grain ?? true;
  const live = useMotionOn(theme?.motion ?? "auto");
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
    <div
      className={["mey-avatar-stage", className].filter(Boolean).join(" ")}
      style={{
        ...themeVarsFor(element, mode, packId),
        ...(contained ? { position: "absolute", height: "100%" } : null),
        ...style,
      }}
      aria-hidden="true"
      data-mey-background
      data-element="sun"
    >
      {(fx.includes("letterpress") || fx.includes("kirby")) && (
        <MeyAvatarPrintField
          bg={SUN_TINT}
          accent={accent}
          speed={live ? spd : 0}
          opacity={op}
          density={den}
          letterpress={fx.includes("letterpress")}
          kirby={fx.includes("kirby")}
        />
      )}
      {fx.includes("speedlines") && <div className="mey-avatar-speedlines" style={froze} />}
      {fx.includes("benday") && <div className="mey-avatar-benday" style={froze} />}
      {/* Halftone pools (Round 17 kit layer): rendered only when the
          halftone effect/layer is requested AND paints only when
          --mey-stage-halftone-opacity is set (CSS fallback 0), so the
          default sun stage is unchanged. */}
      {(fx.includes("halftone") || (layers?.includes("halftone") && !fxExclude?.includes("halftone"))) && (
        <div className="mey-stage__layer mey-stage__layer--halftone" data-mey-layer="halftone" />
      )}
      {fx.includes("burst") && (
        <>
          <svg className="mey-avatar-burst" style={froze} viewBox="0 0 100 100">
            <polygon points={burst16} fill="none" stroke="#1a0b0b" strokeWidth="0.5" />
          </svg>
          <svg className="mey-avatar-burst mey-avatar-burst--2" style={froze} viewBox="0 0 100 100">
            <polygon points={burst16} fill="none" stroke={accent} strokeWidth="0.5" />
          </svg>
        </>
      )}
      {fx.includes("clouds") && (
        <>
          <div className="mey-avatar-cloud mey-avatar-cloud--back" style={froze} />
          <div className="mey-avatar-cloud mey-avatar-cloud--front" style={froze} />
        </>
      )}
      {fx.includes("rays") && (
        <div
          className="mey-avatar-rays"
          style={{
            ...(froze ?? {}),
            ["--mey-avatar-rays-duration" as string]: dur(28),
            ["--mey-avatar-rays-opacity" as string]: 0.06 * op,
          }}
        />
      )}
      {fx.includes("wind") && (
        <>
          <div
            className="mey-avatar-wind"
            style={{
              ...(froze ?? {}),
              ["--mey-avatar-wind-duration" as string]: dur(26),
              ["--mey-avatar-wind-opacity" as string]: 0.05 * op,
            }}
          />
          <div
            className="mey-avatar-wind mey-avatar-wind--soft"
            style={{
              ...(froze ?? {}),
              ["--mey-avatar-wind-duration" as string]: dur(26),
              ["--mey-avatar-wind-opacity" as string]: 0.05 * op,
            }}
          />
        </>
      )}
      {fx.includes("caption") && (
        <div className="mey-avatar-caption-field" style={{ opacity: op }}>
          {CAPTIONS.map((c) => (
            <span
              key={c.text}
              className="mey-avatar-caption"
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
        <div className="mey-avatar-ember-field" style={{ ["--mey-avatar-effect-opacity" as string]: op }}>
          {embers.map((e) => (
            <span
              key={e.key}
              className="mey-avatar-ember"
              style={{
                left: `${e.left}%`,
                width: e.size,
                height: e.size,
                ["--mey-avatar-ember-duration" as string]: `${e.dur}s`,
                ["--mey-avatar-ember-drift" as string]: `${e.drift}vw`,
                animationDelay: `${e.delay}s`,
                ...(froze ?? {}),
              }}
            />
          ))}
        </div>
      )}
      {grain && <div className="mey-avatar-grain" />}
    </div>
  );
}
