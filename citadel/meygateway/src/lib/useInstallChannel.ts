"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MeyInstallOutcome } from "@meymatrix/pwa/react";

/**
 * The gateway end of the install channel. Store buttons open the
 * target app with `?install=1&return=<this store>`; the target's
 * MeyPwaPrompt reports the outcome back via postMessage. Only
 * messages from allowlisted app origins (prod subdomains, fleet dev
 * subdomains, registry localhost ports) and only the kit's message
 * shape are accepted — foreign payloads are ignored.
 */
export function useMeyInstallChannel(
  allowedOrigins: Set<string>,
  onOutcome: (app: string, outcome: MeyInstallOutcome) => void,
) {
  const handlerRef = useRef(onOutcome);
  handlerRef.current = onOutcome;
  const originsRef = useRef(allowedOrigins);
  originsRef.current = allowedOrigins;

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!originsRef.current.has(event.origin)) return;
      const data = event.data as { type?: unknown; app?: unknown; outcome?: unknown } | null;
      if (!data || data.type !== "mey-install-result") return;
      if (typeof data.app !== "string" || data.app.length === 0) return;
      if (data.outcome !== "installed" && data.outcome !== "dismissed" && data.outcome !== "instructions") return;
      handlerRef.current(data.app, data.outcome);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
}

/** Per-entry outcome state for store cards: null → installing → final. */
export type CardInstallState = "installing" | MeyInstallOutcome | null;

export function useCardInstallStates() {
  const [states, setStates] = useState<Record<string, CardInstallState>>({});
  const mark = useCallback((key: string, value: CardInstallState) => {
    setStates((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
  }, []);
  return { states, mark };
}
