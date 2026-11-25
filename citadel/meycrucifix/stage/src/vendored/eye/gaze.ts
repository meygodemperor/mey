/**
 * Vendored gaze bus — wander-only port of `@meymatrix/ui`'s `src/eye/gaze.ts`.
 *
 * The kiosk has no pointer, so the follow half is dropped entirely (no
 * pointermove listener, no tracking branch, no per-frame fan-out loop):
 * every channel always wanders, exactly as the kit behaves after 5 s idle.
 * Timings, stagger, upward bias, blink counter and reduced-motion freeze are
 * verbatim. One channel per element, so same-element eyes glance together
 * and different elements run their own cycles.
 */
export interface MeyGaze {
  x: number;
  y: number;
  wandering: true;
  /** increments to force a blink burst */
  blinkAt: number;
}

/** Blink loop period. The kit uses 4.6 s; the board runs it at half rate
 * (operator call — twelve phased eyes blinked constantly at 4.6 s). */
export const BLINK_PERIOD_S = 9.2;
/** Saccade burst cadence. The kit bursts every 4th saccade; the board
 * bursts every 8th, matching the halved loop. */
export const BLINK_HOP_EVERY = 8;
const DWELL_MIN = 1500;
const DWELL_VAR = 2500;

type Listener = (g: MeyGaze) => void;

interface Channel {
  listeners: Set<Listener>;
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
let reduced = false;

const channels = new Map<string, Channel>();

function viewOf(ch: Channel): MeyGaze {
  return { x: ch.wx, y: ch.wy, wandering: true, blinkAt: ch.blinkAt };
}

function scheduleSaccade(element: string, ch: Channel) {
  if (ch.timer) clearTimeout(ch.timer);
  ch.timer = setTimeout(() => {
    if (reduced || ch.listeners.size === 0) {
      scheduleSaccade(element, ch);
      return;
    }
    ch.hops++;
    ch.wx = (Math.random() * 2 - 1) * 0.5;
    ch.wy = (Math.random() * 2 - 1) * 0.5 - 0.08;
    if (ch.hops % BLINK_HOP_EVERY === 0) ch.blinkAt++;
    const v = viewOf(ch);
    for (const l of ch.listeners) l(v);
    scheduleSaccade(element, ch);
  }, DWELL_MIN + Math.random() * DWELL_VAR);
}

function ensureChannel(element: string): Channel {
  const existing = channels.get(element);
  if (existing) return existing;
  const ch: Channel = {
    listeners: new Set(),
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
  reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Subscribe to gaze updates for an element. Returns unsubscribe. */
export function subscribeGaze(element: string, l: Listener): () => void {
  ensureStarted();
  const ch = ensureChannel(element);
  ch.listeners.add(l);
  l(viewOf(ch));
  return () => {
    ch.listeners.delete(l);
  };
}

export function gazeReducedMotion(): boolean {
  ensureStarted();
  return reduced;
}
