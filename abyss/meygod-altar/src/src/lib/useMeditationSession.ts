import { useCallback, useEffect, useRef, useState } from "react";

export type BreathPhase = "idle" | "inhale" | "hold" | "exhale";
export type SessionStatus = "idle" | "running" | "done";

export interface BreathStep {
  phase: "inhale" | "hold" | "exhale";
  seconds: number;
}

export const PHASE_LABEL: Record<BreathStep["phase"], string> = {
  inhale: "Breathe in",
  hold: "Hold",
  exhale: "Breathe out",
};

interface State {
  status: SessionStatus;
  phase: BreathPhase;
  phaseLabel: string;
  phaseRemaining: number;
  phaseSeconds: number;
  /** Seconds meditated this session — always counts up (record this later). */
  elapsed: number;
  /** Seconds left (timed), or Infinity for open-ended sessions. */
  remaining: number;
}

/**
 * The meditation session. `pattern` is optional — pass `null` for no breath
 * pacer (the ring rests while the timer runs). `totalSeconds` is optional —
 * pass `null` for open-ended (counts up, ends only on toggle). No pause: the
 * portal toggles start/stop. `elapsed` is exposed for recording to the DB.
 */
export function useMeditationSession(
  pattern: BreathStep[] | null,
  totalSeconds: number | null
) {
  const [state, setState] = useState<State>(() => ({
    status: "idle",
    phase: "idle",
    phaseLabel: pattern ? PHASE_LABEL[pattern[0].phase] : "Meditate",
    phaseRemaining: pattern ? pattern[0].seconds : 0,
    phaseSeconds: pattern ? pattern[0].seconds : 0,
    elapsed: 0,
    remaining: totalSeconds ?? Infinity,
  }));

  const statusRef = useRef<SessionStatus>("idle");
  const phaseIndexRef = useRef(0);
  const phaseEndRef = useRef(0);
  const sessionStartRef = useRef(0);

  const commit = useCallback(
    (now: number) => {
      if (statusRef.current !== "running") return;

      let phase = state.phase;
      let phaseLabel = state.phaseLabel;
      let phaseRemaining = state.phaseRemaining;
      let phaseSeconds = state.phaseSeconds;
      if (pattern) {
        let idx = phaseIndexRef.current;
        phaseRemaining = (phaseEndRef.current - now) / 1000;
        if (phaseRemaining <= 0) {
          idx = (idx + 1) % pattern.length;
          phaseIndexRef.current = idx;
          phaseEndRef.current = now + pattern[idx].seconds * 1000;
          phaseRemaining = pattern[idx].seconds;
        }
        const step = pattern[idx];
        phase = step.phase;
        phaseLabel = PHASE_LABEL[step.phase];
        phaseSeconds = step.seconds;
      } else {
        phase = "idle";
        phaseLabel = "Meditate";
        phaseRemaining = 0;
        phaseSeconds = 0;
      }

      const elapsed = (now - sessionStartRef.current) / 1000;
      const remaining =
        totalSeconds === null ? Infinity : Math.max(0, totalSeconds - elapsed);

      setState({
        status: "running",
        phase,
        phaseLabel,
        phaseRemaining,
        phaseSeconds,
        elapsed,
        remaining,
      });

      if (totalSeconds !== null && elapsed >= totalSeconds) {
        statusRef.current = "done";
        setState((s) => ({
          ...s,
          status: "done",
          phase: "idle",
          phaseLabel: "Awakened",
          phaseRemaining: 0,
          phaseSeconds: 0,
          elapsed,
          remaining: 0,
        }));
      }
    },
    [pattern, totalSeconds, state.phase, state.phaseLabel, state.phaseRemaining, state.phaseSeconds]
  );

  useEffect(() => {
    if (statusRef.current !== "running") return;
    const id = setInterval(() => commit(Date.now()), 200);
    return () => clearInterval(id);
  }, [commit]);

  const toggle = useCallback(() => {
    const now = Date.now();
    if (statusRef.current === "running") {
      const elapsed = (now - sessionStartRef.current) / 1000;
      statusRef.current = "done";
      setState((s) => ({
        ...s,
        status: "done",
        phase: "idle",
        phaseLabel: "Awakened",
        phaseRemaining: 0,
        phaseSeconds: 0,
        elapsed,
        remaining: totalSeconds === null ? Infinity : Math.max(0, totalSeconds - elapsed),
      }));
      return;
    }
    // idle or done → begin (fresh session)
    statusRef.current = "running";
    phaseIndexRef.current = 0;
    sessionStartRef.current = now;
    if (pattern) {
      phaseEndRef.current = now + pattern[0].seconds * 1000;
    }
    const first = pattern ? pattern[0] : null;
    setState({
      status: "running",
      phase: first ? first.phase : "idle",
      phaseLabel: first ? PHASE_LABEL[first.phase] : "Meditate",
      phaseRemaining: first ? first.seconds : 0,
      phaseSeconds: first ? first.seconds : 0,
      elapsed: 0,
      remaining: totalSeconds ?? Infinity,
    });
  }, [pattern, totalSeconds]);

  // re-sync the display when pattern/duration change while not running
  useEffect(() => {
    if (statusRef.current === "running") return;
    phaseIndexRef.current = 0;
    setState({
      status: "idle",
      phase: "idle",
      phaseLabel: pattern ? PHASE_LABEL[pattern[0].phase] : "Meditate",
      phaseRemaining: pattern ? pattern[0].seconds : 0,
      phaseSeconds: pattern ? pattern[0].seconds : 0,
      elapsed: 0,
      remaining: totalSeconds ?? Infinity,
    });
  }, [pattern, totalSeconds]);

  return { ...state, toggle };
}
