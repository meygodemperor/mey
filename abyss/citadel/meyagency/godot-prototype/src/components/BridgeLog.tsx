"use client";

import { useEffect, useState } from "react";
import { subscribeBridge, type BridgeMessage } from "@/lib/game-bridge";

const TAPE_CAP = 66;

function formatPayload(payload: unknown): string {
  if (payload === null || payload === undefined) return "—";
  if (typeof payload === "object" && Object.keys(payload).length === 0) return "{}";
  try {
    return JSON.stringify(payload);
  } catch {
    return String(payload);
  }
}

/**
 * BridgeLog — the live tape of everything crossing the app/game boundary.
 * ← in (gold): the game speaking. → out (ember): the app commanding.
 * This panel is the proof the interaction works.
 */
export function BridgeLog() {
  const [tape, setTape] = useState<BridgeMessage[]>([]);

  useEffect(() => {
    return subscribeBridge((msg) => {
      setTape((prev) => [msg, ...prev].slice(0, TAPE_CAP));
    });
  }, []);

  return (
    <section aria-label="Bridge log" className="gp-panel flex h-full flex-col p-5">
      <h2 className="gp-h2">Bridge log</h2>
      {tape.length === 0 ? (
        <p className="text-sm text-gp-ash-dim">
          Silent so far. Light the forge, hammer an ember, or press a command — every
          message crossing the boundary lands here.
        </p>
      ) : (
        <ol className="grid max-h-80 gap-1.5 overflow-y-auto pr-1 font-mono text-xs">
          {tape.map((msg) => (
            <li
              key={msg.id}
              className="flex items-baseline gap-2 rounded border border-gp-line px-2 py-1"
            >
              <span
                aria-label={msg.direction === "in" ? "game to app" : "app to game"}
                className={msg.direction === "in" ? "text-gp-gold" : "text-gp-ember"}
              >
                {msg.direction === "in" ? "←" : "→"}
              </span>
              <span className="shrink-0 font-semibold text-gp-ash">{msg.kind}</span>
              <span className="min-w-0 flex-1 truncate text-gp-ash-dim">
                {formatPayload(msg.payload)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default BridgeLog;
