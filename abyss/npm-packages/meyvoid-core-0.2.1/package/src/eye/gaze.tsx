/** Shared gaze manager — one window listener for all MeyEye instances.
 *
 * Port of HeroEye's pointer+rAF mechanics, generalized:
 * - single `pointermove` listener (mouse + touch-drag + pen), passive
 * - rAF-coalesced subscriber fan-out, no React re-renders in the hot path
 * - idle >5s switches to slow Wheatley saccades: lazy wandering glances
 *   with long dwell, occasional double-takes and blink bursts (touch-device fallback)
 * - honors prefers-reduced-motion (frozen centered gaze)
 */
import { useEffect, useState } from "react";

export interface Gaze {
  /** normalized viewport coords, -1..1 */
  x: number;
  y: number;
  /** client px of last pointer (for per-eye directional math) */
  clientX: number;
  clientY: number;
  reduced: boolean;
  wandering: boolean;
  /** increments to force a blink burst (saccade punctuation) */
  blinkAt: number;
  /** pupil size target: follow 0.88 · idle 1.0 · wander 0.93–1.05 · startle 0.72 */
  scale: number;
  /** monotonic saccade id — guards stale spike-settle timers */
  hopId: number;
  /** timestamp until which the startle constrict+shiver holds */
  startleAt: number;
}

// Wheatley tuning — one spot, tweak freely.
export const GAZE_TUNING = {
  followScale: 0.88,
  idleScale: 1.0,
  startleScale: 0.72,
  minScale: 0.68,
  maxScale: 1.21,
  startleMs: 400,
  /** pointer speed (px/ms) above which the eye flinches */
  startleVelocity: 3.5,
} as const;

type Listener = (g: Gaze) => void;

const listeners = new Set<Listener>();
let started = false;
let raf = 0;
let lastMove = 0;
let lastPX = 0;
let lastPY = 0;
let lastPT = 0;
let startleToken = 0;
let saccadeTimer: ReturnType<typeof setTimeout> | null = null;
let saccadeCount = 0;
let current: Gaze = { x: 0, y: 0, clientX: 0, clientY: 0, reduced: false, wandering: false, blinkAt: 0, scale: 1, hopId: 0, startleAt: 0 };
let dirty = false;

function clampScale(s: number): number {
  return Math.min(GAZE_TUNING.maxScale, Math.max(GAZE_TUNING.minScale, s));
}

export { clampScale };

function mqReduced(): boolean {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function emit() {
  for (const l of listeners) l(current);
}

function loop() {
  raf = requestAnimationFrame(loop);
  if (current.reduced) return;
  if (dirty) {
    dirty = false;
    current = { ...current, wandering: false };
    emit();
  }
}

function onMove(e: PointerEvent) {
  const now = Date.now();
  lastMove = now;
  const dt = Math.max(1, now - lastPT);
  const v = Math.hypot(e.clientX - lastPX, e.clientY - lastPY) / dt;
  lastPX = e.clientX;
  lastPY = e.clientY;
  lastPT = now;
  const x = (e.clientX / window.innerWidth) * 2 - 1;
  const y = (e.clientY / window.innerHeight) * 2 - 1;
  if (v > GAZE_TUNING.startleVelocity && !current.reduced) {
    // flinch: constrict + shiver, then release back to focus
    const token = ++startleToken;
    current = {
      ...current, x, y, clientX: e.clientX, clientY: e.clientY,
      scale: GAZE_TUNING.startleScale, startleAt: now + GAZE_TUNING.startleMs,
    };
    setTimeout(() => {
      if (token !== startleToken || current.reduced) return;
      current = { ...current, scale: GAZE_TUNING.followScale, startleAt: 0 };
      emit();
    }, GAZE_TUNING.startleMs);
  } else {
    current = {
      ...current, x, y, clientX: e.clientX, clientY: e.clientY,
      scale: GAZE_TUNING.followScale,
    };
  }
  dirty = true;
}

function saccadeTarget(): { x: number; y: number } {
  // curious bias: upward/outward glances, ±0.5 range
  return {
    x: (Math.random() * 2 - 1) * 0.5,
    y: (Math.random() * 2 - 1) * 0.5 - 0.08,
  };
}

function scheduleSaccade() {
  if (saccadeTimer) clearTimeout(saccadeTimer);
  // slow wander: long dwell 1.5–4s between darts (standby ambience, not alerts)
  const dwell = 1500 + Math.random() * 2500;
  saccadeTimer = setTimeout(() => {
    if (current.reduced || listeners.size === 0) {
      scheduleSaccade();
      return;
    }
    if (Date.now() - lastMove > 5000) {
      saccadeCount++;
      // 15% double-take: two quick hops
      const hops = Math.random() < 0.15 ? 2 : 1;
      const hop = (left: number) => {
        if (Date.now() - lastMove <= 5000 || current.reduced) return;
        current = { ...current, hopId: current.hopId + 1 };
        const t = saccadeTarget();
        // every glance picks its own size too — a slow random breathe
        // between 0.93 and 1.05 that lives until the next hop
        const wanderScale = 0.93 + Math.random() * 0.12;
        current = { ...current, wandering: true, ...t, scale: wanderScale };
        // blink burst every 4–7 saccades
        if (saccadeCount % (4 + Math.floor(Math.random() * 4)) === 0) {
          current = { ...current, blinkAt: current.blinkAt + 1 };
        }
        emit();
        if (left > 1) setTimeout(() => hop(left - 1), 320);
      };
      hop(hops);
    }
    scheduleSaccade();
  }, dwell);
}

function ensureStarted() {
  if (started || typeof window === "undefined") return;
  started = true;
  current = { ...current, reduced: mqReduced() };
  lastMove = Date.now();
  window.addEventListener("pointermove", onMove, { passive: true });
  raf = requestAnimationFrame(loop);
  scheduleSaccade();
}

/** Subscribe to gaze updates. Returns unsubscribe. Starts manager on demand. */
export function subscribeGaze(l: Listener): () => void {
  ensureStarted();
  listeners.add(l);
  l(current);
  return () => {
    listeners.delete(l);
  };
}

export function getGaze(): Gaze {
  return current;
}

/** React hook — re-renders on gaze change (use sparingly; MeyEye bypasses). */
export function useGaze(): Gaze {
  const [g, setG] = useState<Gaze>(() => {
    ensureStarted();
    return current;
  });
  useEffect(() => subscribeGaze(setG), []);
  return g;
}

/** Optional provider — ensures the manager starts at layout root. */
export function GazeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    ensureStarted();
    return () => {
      // keep singleton alive across remounts; listeners clean themselves
    };
  }, []);
  return <>{children}</>;
}

export function __resetGazeForTests() {
  if (typeof window !== "undefined") {
    cancelAnimationFrame(raf);
    if (saccadeTimer) clearTimeout(saccadeTimer);
    window.removeEventListener("pointermove", onMove);
  }
  listeners.clear();
  started = false;
  dirty = false;
  saccadeCount = 0;
  saccadeTimer = null;
  startleToken = 0;
  current = { x: 0, y: 0, clientX: 0, clientY: 0, reduced: false, wandering: false, blinkAt: 0, scale: 1, hopId: 0, startleAt: 0 };
}
