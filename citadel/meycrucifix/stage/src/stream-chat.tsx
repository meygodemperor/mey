import type { ChatMessage, ChatState } from "./chat";
import { PinnedMessage } from "./pinned";

const LABEL: Record<ChatState, string> = {
  connecting: "Connecting",
  live: "Live chat",
  offline: "Offline",
  failing: "Failing",
};

/**
 * StreamChat — the right rail: a borderless paper wash, the pinned founder
 * line, then avatar chips and timestamped two-line messages. The header is
 * the channel state: CONNECTING / LIVE CHAT / OFFLINE / FAILING.
 */
export function StreamChat({
  messages,
  viewers,
  state,
  pin,
}: {
  messages: ChatMessage[];
  viewers?: string;
  state: ChatState;
  pin?: string;
}) {
  return (
    <div className="mey-stream-chat">
      <div className="mey-stream-chat-head">
        <span className="mey-stream-chat-live" data-state={state} aria-hidden="true" />
        <p className="mey-stream-chat-title">{LABEL[state]}</p>
        {viewers != null && <span className="mey-stream-chat-count">{viewers}</span>}
      </div>

      <PinnedMessage text={pin} />

      <ol className="mey-stream-chat-log" role="log" aria-live="off" aria-label="Live chat">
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
