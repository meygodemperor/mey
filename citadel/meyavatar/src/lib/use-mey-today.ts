/**
 * Live board day — `meyToday()` as reactive state. The Transcend board's day
 * rolls at 3am device-local, but long-lived surfaces (the wallpaper mandala
 * left open overnight) never re-render on their own — memos keyed on
 * `meyToday()` stay frozen on yesterday and solid tags linger past reset.
 * Tab switches only fixed it by forcing a remount.
 *
 * The hook polls the day key and re-checks on foregrounding, so ink tags
 * land on their own at the boundary.
 */
"use client";

import { useEffect, useState } from "react";
import { meyToday } from "./transcend";

/** Check rhythm — cheap string compare, tight enough that the 3am flip lands promptly. */
const MEY_TODAY_POLL_MS = 30_000;

export function useMeyToday(): string {
  const [today, setToday] = useState(() => meyToday());

  useEffect(() => {
    const check = () => {
      const next = meyToday();
      setToday((prev) => (prev === next ? prev : next));
    };
    check();
    const timer = setInterval(check, MEY_TODAY_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return today;
}
