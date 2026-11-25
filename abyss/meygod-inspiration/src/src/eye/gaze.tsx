/** Shared gaze manager — one window listener for all MeyEye instances.
 *
 * Port of HeroEye's pointer+rAF mechanics, generalized:
 * - single `pointermove` listener (mouse + touch-drag + pen), passive
 * - rAF-coalesced subscriber fan-out, no React re-renders in the hot path
 * - idle >5s switches to slow Wheatley saccades: lazy wandering glances
 *   with long dwell, occasional double-takes and blink bursts (touch-device fallback)
 * - honors prefers-reduced-motion (frozen centered gaze)
 *
 * Channels: pointer-follow is global (every eye tracks your cursor), but
 * each idle/wander loop runs PER CHANNEL. Same channel → same loop
 * (same wander targets, same blink bursts, same phase); different
 * channels drift apart. MeyEye subscribes with its variant name, so all
 * god eyes share one loop while cult/buddy/hero/foundry/empire/vanguard
 * eyes each keep their own.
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

/** Deterministic 0..1 phase for a channel name — same channel, same loop. */
export function hashChannel(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

// --- global pointer state (shared by every channel) ---
let started = false;
let raf = 0;
let lastMove = 0;
let lastPX = 0;
let lastPY = 0;
let lastPT = 0;
let startleToken = 0;
let reduced = false;
let pointer = { x: 0, y: 0, clientX: 0, clientY: 0 };
let pointerScale: number = GAZE_TUNING.idleScale;
let pointerStartleAt = 0;
let dirty = false;

interface Channel {
  listeners: Set<Listener>;
  // wander state (this channel's own idle loop)
  wandering: boolean;
  wx: number;
  wy: number;
  wscale: number;
  blinkAt: number;
  hopId: number;
  saccadeCount: number;
  timer: ReturnType<typeof setTimeout> | null;
}

const channels = new Map<string, Channel>();

function clampScale(s: number): number {
  return Math.min(GAZE_TUNING.maxScale, Math.max(GAZE_TUNING.minScale, s));
}

export { clampScale };

function mqReduced(): boolean {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Merge global pointer state with one channel's wander state. */
function viewOf(ch: Channel): Gaze {
  return {
    x: ch.wandering ? ch.wx : pointer.x,
    y: ch.wandering ? ch.wy : pointer.y,
    clientX: pointer.clientX,
    clientY: pointer.clientY,
    reduced,
    wandering: ch.wandering,
    blinkAt: ch.blinkAt,
    scale: ch.wandering ? ch.wscale : pointerScale,
    hopId: ch.hopId,
    startleAt: pointerStartleAt,
  };
}

function emitChannel(ch: Channel) {
  const v = viewOf(ch);
  for (const l of ch.listeners) l(v);
}

function emitAll() {
  for (const ch of channels.values()) emitChannel(ch);
}

function loop() {
  raf = requestAnimationFrame(loop);
  if (reduced) return;
  if (dirty) {
    dirty = false;
    emitAll();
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
  // any pointer motion drops every channel out of wander and into follow
  for (const ch of channels.values()) ch.wandering = false;
  if (v > GAZE_TUNING.startleVelocity && !reduced) {
    // flinch: constrict + shiver, then release back to focus
    const token = ++startleToken;
    pointer = { x, y, clientX: e.clientX, clientY: e.clientY };
    pointerScale = GAZE_TUNING.startleScale;
    pointerStartleAt = now + GAZE_TUNING.startleMs;
    setTimeout(() => {
      if (token !== startleToken || reduced) return;
      pointerScale = GAZE_TUNING.followScale;
      pointerStartleAt = 0;
      emitAll();
    }, GAZE_TUNING.startleMs);
  } else {
    pointer = { x, y, clientX: e.clientX, clientY: e.clientY };
    pointerScale = GAZE_TUNING.followScale;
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

function scheduleSaccade(name: string, ch: Channel) {
  if (ch.timer) clearTimeout(ch.timer);
  // slow wander: long dwell 1.5–4s between darts (standby ambience, not alerts)
  const dwell = 1500 + Math.random() * 2500;
  ch.timer = setTimeout(() => {
    if (reduced || ch.listeners.size === 0) {
      scheduleSaccade(name, ch);
      return;
    }
    if (Date.now() - lastMove > 5000) {
      ch.saccadeCount++;
      // 15% double-take: two quick hops
      const hops = Math.random() < 0.15 ? 2 : 1;
      const hop = (left: number) => {
        if (Date.now() - lastMove <= 5000 || reduced) return;
        ch.hopId++;
        const t = saccadeTarget();
        // every glance picks its own size too — a slow random breathe
        // between 0.93 and 1.05 that lives until the next hop
        ch.wscale = 0.93 + Math.random() * 0.12;
        ch.wandering = true;
        ch.wx = t.x;
        ch.wy = t.y;
        // blink burst every 4–7 saccades
        if (ch.saccadeCount % (4 + Math.floor(Math.random() * 4)) === 0) {
          ch.blinkAt++;
        }
        emitChannel(ch);
        if (left > 1) setTimeout(() => hop(left - 1), 320);
      };
      hop(hops);
    }
    scheduleSaccade(name, ch);
  }, dwell);
}

function ensureChannel(name: string): Channel {
  const existing = channels.get(name);
  if (existing) return existing;
  const ch: Channel = {
    listeners: new Set(),
    wandering: false,
    wx: 0,
    wy: 0,
    wscale: 1,
    blinkAt: 0,
    hopId: 0,
    saccadeCount: Math.floor(hashChannel(name) * 7),
    timer: null,
  };
  channels.set(name, ch);
  // stagger loop starts so channels don't open in sync
  const stagger = Math.floor(hashChannel(`t0:${name}`) * 2500);
  ch.timer = setTimeout(() => scheduleSaccade(name, ch), stagger);
  return ch;
}

function ensureStarted() {
  if (started || typeof window === "undefined") return;
  started = true;
  reduced = mqReduced();
  lastMove = Date.now();
  window.addEventListener("pointermove", onMove, { passive: true });
  raf = requestAnimationFrame(loop);
}

/** Subscribe to gaze updates on a channel. Returns unsubscribe. Starts manager on demand. */
export function subscribeGaze(channel: string, l: Listener): () => void {
  ensureStarted();
  const ch = ensureChannel(channel);
  ch.listeners.add(l);
  l(viewOf(ch));
  return () => {
    ch.listeners.delete(l);
  };
}

export function getGaze(channel = "shared"): Gaze {
  const ch = channels.get(channel);
  if (!ch) {
    return {
      ...pointer, reduced, wandering: false,
      blinkAt: 0, scale: pointerScale, hopId: 0, startleAt: pointerStartleAt,
    };
  }
  return viewOf(ch);
}

/** React hook — re-renders on gaze change (use sparingly; MeyEye bypasses). */
export function useGaze(channel = "shared"): Gaze {
  const [g, setG] = useState<Gaze>(() => {
    ensureStarted();
    return getGaze(channel);
  });
  useEffect(() => subscribeGaze(channel, setG), [channel]);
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
    for (const ch of channels.values()) {
      if (ch.timer) clearTimeout(ch.timer);
    }
    window.removeEventListener("pointermove", onMove);
  }
  channels.clear();
  started = false;
  dirty = false;
  startleToken = 0;
  reduced = false;
  pointer = { x: 0, y: 0, clientX: 0, clientY: 0 };
  pointerScale = GAZE_TUNING.idleScale;
  pointerStartleAt = 0;
}
