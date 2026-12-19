"use client";

import { useState } from "react";
import { MeyButton, MeyCard, MeyInput, MeyTag } from "@meymatrix/ui";
import {
  ASSISTANT_QUESTIONS,
  assistantAnswer,
  derivedSummary,
  type AssistantContext,
} from "@/lib/matrix";

interface Msg {
  role: "user" | "assistant";
  text: string;
}

/**
 * AssistantChat — the Mey assistant seat. Rule-based derived
 * summaries over the trainee's OWN session rows: every answer is
 * computed from those rows by the functions in lib/matrix.ts and
 * labelled as derived. There is no language model behind this
 * surface and no claim of one.
 */
export default function AssistantChat({ context }: { context: AssistantContext }) {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      text: derivedSummary(context).join("\n"),
    },
  ]);
  const [draft, setDraft] = useState("");
  const rowCount = context.sessions.length;

  function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    setMessages((m) => [
      ...m,
      { role: "user", text: q },
      { role: "assistant", text: assistantAnswer(context, q) },
    ]);
    setDraft("");
  }

  return (
    <div className="grid gap-5">
      <MeyCard className="flex flex-wrap items-center gap-3 p-4">
        <MeyTag>Derived summaries</MeyTag>
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Rule-based answers computed from your {rowCount} session row{rowCount === 1 ? "" : "s"} —
          not a language model, no free-text generation. If a number is not in your rows, the
          answer says so.
        </p>
      </MeyCard>

      <MeyCard className="grid gap-4 p-5">
        <div className="grid gap-3" aria-live="polite">
          {messages.map((m, i) => (
            <div
              key={i}
              className="max-w-[92%] whitespace-pre-line border p-3 text-sm"
              style={
                m.role === "user"
                  ? {
                      justifySelf: "end",
                      background: "var(--observatory-accent)",
                      color: "var(--mey-accent-ink)",
                      borderColor: "var(--observatory-accent)",
                      borderRadius: 6,
                    }
                  : {
                      justifySelf: "start",
                      background: "var(--mey-surface-muted)",
                      color: "var(--mey-text)",
                      borderColor: "var(--mey-line-strong)",
                      borderLeft: "3px solid var(--observatory-accent)",
                      borderRadius: 6,
                    }
              }
            >
              {m.text}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {ASSISTANT_QUESTIONS.map((q) => (
            <MeyButton key={q} size="sm" variant="outline" onClick={() => ask(q)}>
              {q}
            </MeyButton>
          ))}
        </div>

        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <div className="grid min-w-[220px] flex-1 gap-1.5">
            <MeyInput
              aria-label="Ask about your training data"
              placeholder="Ask about your best run, weakest skill, heart rate…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </div>
          <MeyButton type="submit" disabled={!draft.trim()}>
            Ask the board
          </MeyButton>
        </form>
      </MeyCard>
    </div>
  );
}
