"use client";

import { useEffect, useRef, useState } from "react";
import { CHAT_ARRIVALS, CHAT_SEED, VIEWERS, type MockChatMessage } from "./chat-data";

const ARRIVAL_MS = 7000;
const MAX_LINES = 10;

function clockNow(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

/**
 * StreamChat — the right rail: a borderless paper wash, not a card. Avatar
 * chips, timestamped two-line messages, and a stamp for the viewer count.
 * Messages are simulated.
 */
export function StreamChat() {
  const [messages, setMessages] = useState<MockChatMessage[]>(CHAT_SEED);
  const cursor = useRef(0);
  const seq = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const template = CHAT_ARRIVALS[cursor.current % CHAT_ARRIVALS.length];
      cursor.current += 1;
      seq.current += 1;
      setMessages((prev) =>
        [...prev, { ...template, id: `${template.id}-${seq.current}`, time: clockNow() }].slice(-MAX_LINES),
      );
    }, ARRIVAL_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="mey-stream-chat">
      <div className="mey-stream-chat-head">
        <span className="mey-stream-chat-live" aria-hidden="true" />
        <p className="mey-stream-chat-title">Live chat</p>
        <span className="mey-stream-chat-count">{VIEWERS}</span>
      </div>

      <ol className="mey-stream-chat-log" role="log" aria-live="off" aria-label="Simulated live chat">
        {messages.map((message) => (
          <li key={message.id} className="mey-stream-chat-msg">
            <span className="mey-stream-chat-avatar" data-tone={message.tone} aria-hidden="true">
              {message.nick.slice(0, 1).toUpperCase()}
            </span>
            <div className="mey-stream-chat-body">
              <p className="mey-stream-chat-meta">
                <span className="mey-stream-chat-nick" data-tone={message.tone}>
                  {message.nick}
                </span>
                <time className="mey-stream-chat-time">{message.time}</time>
              </p>
              <p className="mey-stream-chat-text">{message.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
