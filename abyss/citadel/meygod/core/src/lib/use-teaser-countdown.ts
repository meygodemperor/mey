"use client";

/** Teaser ticker hooks — client-time countdown state, SSR-safe. */
import { useEffect, useState } from "react";
import {
  diffParts,
  teaserPhase,
  type TeaserParts,
  type TeaserPhase,
} from "./teaser-date";

/**
 * Ticking DD:HH:MM:SS parts for `target`. Returns `null` until the first
 * client tick (SSR skeleton — no hydration mismatch), then re-syncs every
 * second and whenever the tab becomes visible again.
 */
export function useTeaserCountdown(target: number): TeaserParts | null {
  const [parts, setParts] = useState<TeaserParts | null>(null);

  useEffect(() => {
    const tick = () => setParts(diffParts(target));
    tick();
    const id = setInterval(tick, 1000);
    const onVis = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [target]);

  return parts;
}

/**
 * Live phase for `target`. Returns `null` until mounted — callers render it
 * as the default "countdown" branch during SSR.
 */
export function useTeaserPhase(target: number, liveWindowMs = 0): TeaserPhase | null {
  const [phase, setPhase] = useState<TeaserPhase | null>(null);

  useEffect(() => {
    const tick = () => setPhase(teaserPhase(target, Date.now(), liveWindowMs));
    tick();
    const id = setInterval(tick, 1000);
    const onVis = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [target, liveWindowMs]);

  return phase;
}
