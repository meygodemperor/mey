import { useEffect, useRef, useState } from "react";

export interface ChatMessage {
  id: string;
  nick: string;
  text: string;
  /** `HH:MM` from the bridge (or the simulator). */
  time: string;
  tone?: "hero" | "mod";
}

/**
 * connecting — waiting for the stage server / first state
 * live       — channel live, chat flowing
 * offline    — channel down (normal)
 * failing    — we are supposed to be live but the push or the bridge is broken
 */
export type ChatState = "connecting" | "live" | "offline" | "failing";

const MAX_LINES = 10;
const RETRY_MS = 3000;
const FAIL_AFTER = 3;

/**
 * useLiveChat — Twitch chat from the Pi's bridge over SSE, plus the channel's
 * live state.
 *
 * The server sends `{type:"stats", live, pushing, failing, viewers}`. `pushing`
 * is the operator's intent, so "not live yet" is CONNECTING while a broadcast
 * is coming up — OFFLINE is reserved for a push that is genuinely off. The log
 * is cleared on the offline → live edge so a new broadcast never opens with the
 * previous one's messages.
 */
export function useLiveChat(enabled = true) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [viewers, setViewers] = useState<string | undefined>();
  const [pin, setPin] = useState<string | undefined>();
  const [done, setDone] = useState<Set<string> | undefined>();
  const [autoElements, setAutoElements] = useState<Set<string>>(new Set());
  /** When the last SSE `done` landed (ms) — the poll/SSE freshness race arbiter in main.tsx. */
  const [doneAt, setDoneAt] = useState(0);
  const [state, setState] = useState<ChatState>("connecting");
  const [hydrated, setHydrated] = useState(false);
  const wasLive = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let source: EventSource | null = null;
    let retry: number | undefined;
    let failures = 0;

    const connect = () => {
      source = new EventSource("/events");
      source.onmessage = (event) => {
        failures = 0;
        try {
          const data = JSON.parse(event.data) as
            | {
                type: "chat";
                id?: string;
                nick: string;
                text: string;
                time?: string;
                tone?: "hero" | "mod";
              }
            | {
                type: "stats";
                live?: boolean;
                pushing?: boolean;
                failing?: boolean;
                viewers?: string | number;
                pin?: string;
                done?: string[];
                auto?: string[];
              };
          if (data.type === "chat") {
            const time =
              data.time ??
              `${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
            setMessages((prev) =>
              [
                ...prev,
                {
                  id: data.id ?? `${data.nick}-${time}-${prev.length}`,
                  nick: data.nick,
                  text: data.text,
                  time,
                  tone: data.tone,
                },
              ].slice(-MAX_LINES),
            );
          } else if (data.type === "stats") {
            const pushing = data.pushing ?? false;
            setState(
              !pushing ? "offline" : data.live ? "live" : data.failing ? "failing" : "connecting",
            );
            if (data.viewers != null) setViewers(String(data.viewers));
            if (typeof data.pin === "string") setPin(data.pin);
            if (Array.isArray(data.done)) {
              setDone(new Set(data.done.filter((v): v is string => typeof v === "string")));
              setAutoElements(new Set(Array.isArray(data.auto) ? data.auto.filter((v): v is string => typeof v === "string") : []));
              setDoneAt(Date.now());
            }
            setHydrated(true);
          }
        } catch {
          /* a malformed line must never take the stage down */
        }
      };
      source.onerror = () => {
        source?.close();
        failures += 1;
        setState(failures >= FAIL_AFTER ? "failing" : "connecting");
        retry = window.setTimeout(connect, RETRY_MS);
      };
    };

    connect();
    return () => {
      source?.close();
      if (retry) window.clearTimeout(retry);
    };
  }, [enabled]);

  // Going live starts a new broadcast: drop the previous chat, keep the pin.
  useEffect(() => {
    if (state === "live" && !wasLive.current) setMessages([]);
    wasLive.current = state === "live";
  }, [state]);

  return { messages, viewers, state, hydrated, pin, done, doneAt, autoElements };
}
