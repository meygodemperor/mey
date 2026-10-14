"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import type { MeyCoreElement } from "../elements";
import { isMeyCoreElement } from "../elements";
import { emblemSpec, viewportForEye } from "../emblems";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { hashElement, subscribeGaze } from "./gaze";
import "./eye.css";

/** Responsive eye width in px — missing breakpoints inherit downward. */
export interface MeyEyeSize {
  base?: number;
  sm?: number;
  md?: number;
  lg?: number;
}

export interface MeyEyeProps {
  /** The element to render. Falls back to the MeyProvider default. */
  element?: MeyCoreElement;
  /** Eye width in px — uniform across all twelve elements. Height follows
   * aspect. An object sizes per breakpoint (missing inherit downward);
   * omitted inherits an ancestor's --eye-w* vars (e.g. the nav). */
  size?: number | MeyEyeSize;
  /** Fill the parent width instead of a fixed size. */
  fluid?: boolean;
  /** Static mark: no follow, no blink, fixed pupil. Default off. */
  emblem?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** MeyEye — the living eye. Solid mastered eye, pupil roaming on top. */
export function MeyEye({
  element: elementProp,
  size = 222,
  fluid = false,
  emblem = false,
  label,
  className,
  style,
}: MeyEyeProps) {  const ctx = useMeyElement();
  const element = resolveMeyElement(elementProp, ctx, "MeyEye");
  if (!isMeyCoreElement(element)) {
    throw new Error(`MeyEye: "${element}" is a title-only element — no eye geometry.`);
  }
  const spec = emblemSpec(element);
  const [vbx, vby, vbw, vbh] = spec.viewBox.split(" ").map(Number);
  // Fixed number → exact legacy behavior (aspect-adjusted inline width),
  // vars seeded uniformly so breakpoints agree. Object → per-breakpoint
  // vars, width from eye.css. fluid → full-bleed, vars untouched.
  const pxWidth = typeof size === "number" ? viewportForEye(spec.viewBox, size) : undefined;
  const responsiveVars =
    size !== undefined && typeof size !== "number"
      ? (Object.fromEntries(
          Object.entries(size)
            .filter(([, v]) => v !== undefined)
            .map(([bp, v]) => [
              bp === "base" ? "--eye-w" : `--eye-w-${bp}`,
              `${viewportForEye(spec.viewBox, v as number)}px`,
            ]),
        ) as CSSProperties)
      : undefined;

  const wrapRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const blinkId = `mey-blink-${uid}`;
  const blinkClass = emblem ? undefined : blinkId;
  // Per-element loop phase: same element shares blink rhythm, different
  // elements land at different points in the cycle. Negative delay starts
  // mid-cycle — no waiting, no mount-time lockstep.
  const blinkDelay = emblem ? "0s" : `-${(hashElement(element) * 4.6).toFixed(2)}s`;
  const blinkSeen = useRef(0);

  const maxTravel = spec.pupil.r * 0.16;

  useEffect(() => {
    if (emblem) return;
    let raf = 0;
    let last = performance.now();
    let pending: { clientX: number; clientY: number; wandering: boolean } | null = null;
    let cur: { x: number; y: number } | null = null;
    let wandering = true;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const wrap = wrapRef.current;
      const pupil = pupilRef.current;
      if (!wrap || !pupil || !pending) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = wrap.getBoundingClientRect();
      const pxPerUnit = r.width / vbw;
      const cx = r.left + (spec.pupil.cx - vbx) * pxPerUnit;
      const cy = r.top + (spec.pupil.cy - vby) * pxPerUnit;
      const dx = (pending.clientX - cx) / pxPerUnit;
      const dy = (pending.clientY - cy) / pxPerUnit;
      const dist = Math.hypot(dx, dy) || 1;
      const s = Math.min(1, maxTravel / dist);
      const tx = dx * s;
      const ty = dy * s;
      if (!cur) {
        cur = { x: tx, y: ty };
      } else {
        const rate = wandering ? 2.5 : 20;
        const k = Math.min(1, dt * rate);
        cur = { x: cur.x + (tx - cur.x) * k, y: cur.y + (ty - cur.y) * k };
      }
      pupil.setAttribute("transform", `translate(${cur.x.toFixed(1)},${cur.y.toFixed(1)})`);
    };
    const unsub = subscribeGaze(element, (g) => {
      wandering = g.wandering;
      if (g.wandering) {
        const wrap = wrapRef.current;
        if (wrap) {
          const r = wrap.getBoundingClientRect();
          pending = {
            clientX: r.left + r.width / 2 + g.x * r.width,
            clientY: r.top + r.height / 2 + g.y * r.height,
            wandering: true,
          };
        }
      } else {
        pending = { clientX: g.clientX, clientY: g.clientY, wandering: false };
      }
      if (g.blinkAt !== blinkSeen.current) {
        blinkSeen.current = g.blinkAt;
        const root = wrapRef.current;
        if (root) {
          root.querySelectorAll(`.${blinkId}`).forEach((n: Element) => {
            const el = n as HTMLElement;
            el.style.animation = "none";
            void el.offsetWidth;
            el.style.animation = "";
          });
        }
      }
    });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
    };
  }, [emblem, element, spec.pupil.cx, spec.pupil.cy, maxTravel, vbw, vbx, vby, blinkId]);

  return (
    <div
      ref={wrapRef}
      className={["mey-eye", className].filter(Boolean).join(" ")}
      style={{
        ...(fluid
          ? { width: "100%" }
          : pxWidth !== undefined
            ? ({ width: `min(${pxWidth}px, 100%)`, "--eye-w": `${pxWidth}px` } as CSSProperties)
            : {}),
        ...responsiveVars,
        aspectRatio: `${vbw} / ${vbh}`,
        ...style,
      }}
      role="img"
      aria-label={label ?? (emblem ? `Mey${element} emblem` : `Mey${element} watchful eye`)}
    >
      <svg viewBox={spec.viewBox} width="100%" height="100%" style={{ overflow: "visible" }}>
        <path id="shape" d={spec.shape} fill={spec.accent} />
        <g className={blinkClass}>
          <path id="eye" d={spec.eye} fill="#ffffff" />
        </g>
        <g className={blinkClass}>
          <g ref={pupilRef}>
            <circle
              id="pupil"
              cx={spec.pupil.cx}
              cy={spec.pupil.cy}
              r={spec.pupil.r}
              fill="#030d07"
            />
          </g>
        </g>
      </svg>
      {!emblem && (
        <style>{`.${blinkId} { transform-box: fill-box; transform-origin: center; animation: ${blinkId} 4.6s infinite; animation-delay: ${blinkDelay}; }
        @keyframes ${blinkId} { 0%, 93%, 100% { transform: scaleY(1); } 95%, 96% { transform: scaleY(0.08); } }
        @media (prefers-reduced-motion: reduce) { .${blinkId} { animation: none; } }`}</style>
      )}
    </div>
  );
}
