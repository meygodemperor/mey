import { useEffect, useState } from "react";
import { StaticGateway } from "./vendored/gateway/StaticGateway";
import type { GatewayElement } from "./vendored/gateway/emblems";
import "./offline-gateway.css";

/**
 * Bottom tag per gateway eye — voiced by the site element, not the eye.
 * Mirrors `meyavatar/src/lib/gateway-tags.ts` except shadow, which reads
 * Celebrate here (operator wording; the app copy is owned by another bot).
 */
const GATEWAY_TAGS: Record<GatewayElement, string> = {
  wheel: "Boulder",
  cross: "Sacrifice",
  sky: "Transcend",
  fire: "Exercise",
  air: "Meditation",
  earth: "Labor",
  water: "Read",
  sun: "Trial",
  lightning: "Inspiration",
  abyss: "Failure",
  shadow: "Celebrate",
  tree: "Help",
};

/**
 * OfflineGateway — the Transcend board as the offline screen panel. Read-only:
 * the full mandala with its tags, `solid` when done, `ink` when not. No taps,
 * no holds, no pages — the TV is glance-only all day.
 *
 * Framed by the $1B headline (top) and four day-counters (corners).
 */
export function OfflineGateway({ done, autoElements }: { done: Set<string>; autoElements?: Set<string> }) {
  const counts = useCornerCounts();
  return (
    <div className="mey-offline-gateway" role="group" aria-label="Transcend — today's board">
      <div className="mey-offline-billion" aria-label="One billion dollars">
        <span>$</span>1<span>,</span>000<span>,</span>000<span>,</span>000
      </div>
      <div className="mey-offline-board">
        <StaticGateway
          label="Transcend — today's board"
          tags={(element) => ({
            title: GATEWAY_TAGS[element],
            done: done.has(element),
            // Auto-completed tasks wear black ink (mirrors the app).
            autoDone: !!autoElements?.has(element),
          })}
        />
      </div>
      <div className="mey-offline-corner mey-offline-corner--tl">
        <span>POWER</span>
        <strong>{counts.power}</strong>
      </div>
      <div className="mey-offline-corner mey-offline-corner--tr">
        <span>WISDOM</span>
        <strong>{counts.wisdom}</strong>
      </div>
      <div className="mey-offline-corner mey-offline-corner--bl">
        <span>HERO</span>
        <strong>{counts.hero}</strong>
      </div>
      <div className="mey-offline-corner mey-offline-corner--br">
        <span>AWAKEN</span>
        <strong>{counts.awaken}</strong>
      </div>
    </div>
  );
}

const POLL_MS = 60000;
const COUNT_MS = 3600000;

/** Device-local midnight for day math (noon-safe). */
function atMidnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Device-local board day for day math (3am boundary, like the app). */
function boardToday(): Date {
  const now = new Date();
  if (now.getHours() < 3) now.setDate(now.getDate() - 1);
  return atMidnight(now);
}

const DAY_MS = 86400000;

/**
 * Corner counters. HERO counts up from 12 Jan 2026; POWER / AWAKEN / WISDOM
 * count down to their dates, clamped at 0. Recomputed hourly.
 */
export function useCornerCounts() {
  const compute = () => {
    const today = boardToday();
    const since = (from: Date) => Math.floor((today.getTime() - atMidnight(from).getTime()) / DAY_MS);
    const until = (to: Date) =>
      Math.max(0, Math.ceil((atMidnight(to).getTime() - today.getTime()) / DAY_MS));
    return {
      hero: since(new Date(2026, 0, 12)),
      power: until(new Date(2027, 9, 13)),
      awaken: until(new Date(2027, 6, 7)),
      wisdom: until(new Date(2027, 0, 12)),
    };
  };
  const [counts, setCounts] = useState(compute);
  useEffect(() => {
    const id = window.setInterval(() => setCounts(compute()), COUNT_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") setCounts(compute());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return counts;
}

/**
 * Today's done set from the Pi proxy (`GET /transcend-today`), polled every
 * 60 s. The proxy caches Supabase for 60 s too, so worst-case staleness after
 * marking in the app is ~2 min; steady state is ~1 min. Any failure means all
 * ink — the board stays up and keeps retrying.
 */
export function useTranscendToday(): { done: Set<string>; at: number; autoElements: Set<string> } {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [autoElements, setAutoElements] = useState<Set<string>>(new Set());
  /** When the last successful poll landed (ms) — freshness arbiter in main.tsx. */
  const [at, setAt] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const response = await fetch("/transcend-today", { cache: "no-store" });
        if (!response.ok) return;
        const payload = (await response.json()) as { done?: unknown; auto?: unknown };
        if (!alive || !Array.isArray(payload.done)) return;
        setDone(new Set(payload.done.filter((value): value is string => typeof value === "string")));
        setAutoElements(new Set(Array.isArray(payload.auto) ? payload.auto.filter((value): value is string => typeof value === "string") : []));
        setAt(Date.now());
      } catch {
        /* all ink until the next poll */
      }
    };
    void load();
    const id = window.setInterval(load, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return { done, at, autoElements };
}
