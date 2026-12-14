import { useSyncExternalStore } from "react";

/** Motion policy for ambient stages — shared by the element backgrounds. */

export function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** `auto` follows the OS preference; `full` always animates; `calm`/`off`
 * freeze the stage in place (layers stay visible, keyframes stop). */
export function motionOn(motion: string): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (motion === "auto") return !reducedMotion();
  return true;
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void): () => void {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Hydration-safe reduced-motion read: the server snapshot is `false`, so
 * the first client render matches the server HTML exactly; React then
 * re-renders with the real preference after hydration (no attribute
 * mismatch, and reduced-motion still freezes the stage once mounted).
 * Reading matchMedia during render via `motionOn` mismatches SSR for
 * reduced-motion users — use this hook in components instead.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** Hook twin of `motionOn` — same policy, hydration-safe. */
export function useMotionOn(motion: string): boolean {
  const reduced = useReducedMotion();
  if (motion === "off" || motion === "calm") return false;
  if (motion === "auto") return !reduced;
  return true;
}
