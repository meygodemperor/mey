/** Shared gaze manager — one window listener for every MeyEye.
 *
 * Streamlined: pointer-follow plus a slow idle wander, nothing else.
 * - single passive `pointermove` listener, rAF-coalesced fan-out
 * - no React re-renders in the hot path (eyes move pupils via DOM refs)
 * - one wander state machine PER ELEMENT: all air eyes glance together,
 *   fire runs its own loop; timings stagger so elements don't wake in sync
 * - idle >5s: slow glances (1.5–4s dwell, upward/outward bias); any pointer
 *   motion drops every channel back to follow
 * - fixed pupil size everywhere; prefers-reduced-motion freezes all gaze
 */
import type { MeyElement } from "../elements";

export interface MeyGaze {
  /** normalized viewport coords, -1..1 */
  x: number;
  y: number;
  /** client px of last pointer (per-eye directional math) */
  clientX: number;
  clientY: number;
  wandering: boolean;
  /** increments to force a blink burst */
  blinkAt: number;
}

const IDLE_MS = 5000;
const DWELL_MIN = 1500;
const DWELL_VAR = 2500;

type Listener = (g: MeyGaze) => void;

interface Channel {
  listeners: Set<Listener>;
  wandering: boolean;
  wx: number;
  wy: number;
  blinkAt: number;
  hops: number;
  timer: ReturnType<typeof setTimeout> | null;
}

/** Deterministic 0..1 phase — same element, same loop timing. */
export function hashElement(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

let started = false;
let raf = 0;
let lastMove = 0;
let reduced = false;
let pointer = { x: 0, y: 0, clientX: 0, clientY: 0 };
let dirty = false;

const channels = new Map<MeyElement, Channel>();

function viewOf(ch: Channel): MeyGaze {
  return {
    x: ch.wandering ? ch.wx : pointer.x,
    y: ch.wandering ? ch.wy : pointer.y,
    clientX: pointer.clientX,
    clientY: pointer.clientY,
    wandering: ch.wandering,
    blinkAt: ch.blinkAt,
  };
}

function emitAll() {
  for (const ch of channels.values()) {
    const v = viewOf(ch);
    for (const l of ch.listeners) l(v);
  }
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
  lastMove = Date.now();
  pointer = {
    x: (e.clientX / window.innerWidth) * 2 - 1,
    y: (e.clientY / window.innerHeight) * 2 - 1,
    clientX: e.clientX,
    clientY: e.clientY,
  };
  for (const ch of channels.values()) ch.wandering = false;
  dirty = true;
}

function scheduleSaccade(element: MeyElement, ch: Channel) {
  if (ch.timer) clearTimeout(ch.timer);
  ch.timer = setTimeout(() => {
    if (reduced || ch.listeners.size === 0) {
      scheduleSaccade(element, ch);
      return;
    }
    if (Date.now() - lastMove > IDLE_MS) {
      ch.hops++;
      ch.wandering = true;
      ch.wx = (Math.random() * 2 - 1) * 0.5;
      ch.wy = (Math.random() * 2 - 1) * 0.5 - 0.08;
      if (ch.hops % 4 === 0) ch.blinkAt++;
      const v = viewOf(ch);
      for (const l of ch.listeners) l(v);
    }
    scheduleSaccade(element, ch);
  }, DWELL_MIN + Math.random() * DWELL_VAR);
}

function ensureChannel(element: MeyElement): Channel {
  const existing = channels.get(element);
  if (existing) return existing;
  const ch: Channel = {
    listeners: new Set(),
    wandering: false,
    wx: 0,
    wy: 0,
    blinkAt: 0,
    hops: Math.floor(hashElement(element) * 4),
    timer: null,
  };
  channels.set(element, ch);
  const stagger = Math.floor(hashElement(`t0:${element}`) * 2500);
  ch.timer = setTimeout(() => scheduleSaccade(element, ch), stagger);
  return ch;
}

function ensureStarted() {
  if (started || typeof window === "undefined") return;
  started = true;
  reduced =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  lastMove = Date.now();
  if (!reduced) window.addEventListener("pointermove", onMove, { passive: true });
  raf = requestAnimationFrame(loop);
}

/** Subscribe to gaze updates for an element. Returns unsubscribe. */
export function subscribeGaze(element: MeyElement, l: Listener): () => void {
  ensureStarted();
  const ch = ensureChannel(element);
  ch.listeners.add(l);
  l(viewOf(ch));
  return () => {
    ch.listeners.delete(l);
  };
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
  reduced = false;
  pointer = { x: 0, y: 0, clientX: 0, clientY: 0 };
}
