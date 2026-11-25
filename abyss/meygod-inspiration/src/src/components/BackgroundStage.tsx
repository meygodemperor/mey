"use client";

import { useMemo } from "react";
import PrintField from "./PrintField";
import { LIGHT_TINTS, motionAllowed, useTheme } from "@/lib/store";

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

export default function BackgroundStage() {
  const { effects, density, speed, opacity, grain, motion, accent, lightTint } = useTheme();
  const live = motionAllowed(motion);
  const bg = LIGHT_TINTS[lightTint]?.bg ?? "#faf8f6";
  // When motion is calm/off, freeze CSS keyframe FX in place (still visible).
  const froze = live ? undefined : ({ animation: "none" } as const);

  const embers = useMemo(() => {
    const n = Math.round((density / 100) * 28);
    return Array.from({ length: n }, (_, i) => {
      const left = (i * 97.3 + 13) % 100;
      const size = 4 + ((i * 53) % 10);
      const dur = (10 + ((i * 37) % 12)) / Math.max(speed, 0.1);
      const delay = -((i * 29) % 14);
      const drift = ((i * 61) % 12) - 6;
      return { left, size, dur, delay, drift, key: i };
    });
  }, [density, speed]);

  const dur = (base: number) => (live ? `${base / Math.max(speed, 0.1)}s` : undefined);

  const burst16 = useMemo(() => burstPoints(48, 38), []);

  return (
    <div className="bg-stage" aria-hidden>
      {(effects.includes("letterpress") || effects.includes("kirby")) && (
        <PrintField
          bg={bg}
          accent={accent}
          speed={live ? speed : 0}
          opacity={opacity}
          density={density}
          letterpress={effects.includes("letterpress")}
          kirby={effects.includes("kirby")}
        />
      )}
      {effects.includes("speedlines") && <div className="speedlines" style={froze} />}
      {effects.includes("benday") && <div className="benday" style={froze} />}
      {effects.includes("burst") && (
        <>
          <svg className="burst-echo" style={froze} viewBox="0 0 100 100">
            <polygon points={burst16} fill="none" stroke="#1a0b0b" strokeWidth="0.5" />
          </svg>
          <svg className="burst-echo burst-echo--2" style={froze} viewBox="0 0 100 100">
            <polygon points={burst16} fill="none" stroke="#ff0606" strokeWidth="0.5" />
          </svg>
        </>
      )}
      {effects.includes("clouds") && (
        <>
          <div className="cloud cloud--back" style={froze} />
          <div className="cloud cloud--front" style={froze} />
        </>
      )}
      {effects.includes("rays") && (
        <div
          className="sky-rays"
          style={{ ["--rays-duration" as string]: dur(28), ["--rays-opacity" as string]: 0.06 * opacity }}
        />
      )}
      {effects.includes("wind") && (
        <>
          <div
            className="wind-currents"
            style={{ ["--wind-duration" as string]: dur(26), ["--wind-opacity" as string]: 0.05 * opacity }}
          />
          <div
            className="wind-currents wind-currents--soft"
            style={{ ["--wind-duration" as string]: dur(26), ["--wind-opacity" as string]: 0.05 * opacity }}
          />
        </>
      )}
      {effects.includes("caption") && (
        <div className="caption-field" style={{ opacity }}>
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
      {effects.includes("embers") && (
        <div className="ember-field" style={{ ["--effect-opacity" as string]: opacity }}>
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
