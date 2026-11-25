import { useEffect, useId, useRef, type ReactNode } from "react";
import { BLINK_PERIOD_S, gazeReducedMotion, hashElement, subscribeGaze } from "./gaze";

/** Pupil + frame geometry the follow loop needs. */
export interface LivingSpec {
  /** "x y w h" frame the SVG renders in — must match the svg viewBox. */
  frame: string;
  pupil: { cx: number; cy: number; r: number };
}

/**
 * Living pupil — exact port of the `@meymatrix/ui` `MeyEye` follow loop,
 * wander-only (the kiosk has no pointer, so the tracking branch is gone).
 * The pupil eases toward each wander target (never jumps), blinks on the
 * 4.6 s loop with the element's hash phase plus a burst every 4th saccade,
 * and freezes under prefers-reduced-motion. No React state in the hot path.
 */
export function useLivingEye(element: string, spec: LivingSpec, enabled: boolean) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const blinkClass = enabled ? `gwg-blink-${uid}` : undefined;
  const blinkDelay = `-${(hashElement(element) * BLINK_PERIOD_S).toFixed(2)}s`;
  const blinkSeen = useRef(0);

  const maxTravel = spec.pupil.r * 0.16;
  const [vbx, vby, vbw] = spec.frame.split(" ").map(Number);

  useEffect(() => {
    if (!enabled || gazeReducedMotion()) return;
    let raf = 0;
    let last = performance.now();
    let pending: { x: number; y: number } | null = null;
    let cur: { x: number; y: number } | null = null;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const wrap = wrapRef.current;
      const pupil = pupilRef.current;
      if (!wrap || !pupil || !pending) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = wrap.getBoundingClientRect();
      const pxPerUnit = r.width / vbw;
      // A not-yet-laid-out eye (width 0) would divide by zero below and poison
      // the pupil with NaN. Skip this frame; the next sized frame recovers.
      if (!(pxPerUnit > 0) || !Number.isFinite(pxPerUnit)) return;
      const cx = r.left + (spec.pupil.cx - vbx) * pxPerUnit;
      const cy = r.top + (spec.pupil.cy - vby) * pxPerUnit;
      const dx = (pending.x - cx) / pxPerUnit;
      const dy = (pending.y - cy) / pxPerUnit;
      const dist = Math.hypot(dx, dy) || 1;
      const s = Math.min(1, maxTravel / dist);
      const tx = dx * s;
      const ty = dy * s;
      if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
      if (!cur || !Number.isFinite(cur.x) || !Number.isFinite(cur.y)) {
        cur = { x: tx, y: ty };
      } else {
        const k = Math.min(1, dt * 2.5);
        cur = { x: cur.x + (tx - cur.x) * k, y: cur.y + (ty - cur.y) * k };
      }
      pupil.setAttribute("transform", `translate(${cur.x.toFixed(1)},${cur.y.toFixed(1)})`);
    };
    const unsub = subscribeGaze(element, (g) => {
      const wrap = wrapRef.current;
      if (wrap) {
        const r = wrap.getBoundingClientRect();
        pending = {
          x: r.left + r.width / 2 + g.x * r.width,
          y: r.top + r.height / 2 + g.y * r.height,
        };
      }
      if (g.blinkAt !== blinkSeen.current) {
        blinkSeen.current = g.blinkAt;
        const root = wrapRef.current;
        if (root) {
          root.querySelectorAll(`.${blinkClass}`).forEach((n: Element) => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [element, enabled, spec.pupil.cx, spec.pupil.cy, maxTravel, vbw, vbx, vby, blinkClass]);

  return { wrapRef, pupilRef, blinkClass, blinkDelay };
}

/** Per-instance blink style — the kit injects this from `MeyEye` itself. */
export function BlinkStyle({ id, delay }: { id: string | undefined; delay: string }): ReactNode | null {
  if (!id) return null;
  return (
    <style>{`.${id} { transform-box: fill-box; transform-origin: center; animation: ${id} ${BLINK_PERIOD_S}s infinite; animation-delay: ${delay}; }
@keyframes ${id} { 0%, 93%, 100% { transform: scaleY(1); } 95%, 96% { transform: scaleY(0.08); } }
@media (prefers-reduced-motion: reduce) { .${id} { animation: none; } }`}</style>
  );
}
