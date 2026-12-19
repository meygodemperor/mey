"use client";

import {
  MeyTranscript,
  type MeyTranscriptMessage,
  type MeyTranscriptPart,
} from "@meymatrix/ui";
import type { MessagePart, SessionMessage } from "@meymatrix/opencode";

/** Adapter: OpenCode wire messages → kit MeyTranscriptMessage[].
 * Modelled on meyprompt's Transcript (app-side mapping only). */

function toolBrief(part: MessagePart): string {
  const input = part.state?.input ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  switch (part.name) {
    case "read":
    case "write":
    case "edit":
      return str(input.path) || str(input.file);
    case "shell":
    case "bash": {
      const cmd = str(input.command);
      return cmd.split("\n")[0].slice(0, 90);
    }
    case "execute":
      return str(input.code).split("\n")[0].slice(0, 90);
    case "grep":
      return str(input.pattern) || str(input.query);
    case "glob":
      return str(input.pattern) || str(input.glob);
    case "task":
      return (
        str(input.description) ||
        str(input.subagent_type) ||
        str(input.prompt).slice(0, 90)
      );
    case "webfetch":
      return str(input.url);
    case "websearch":
      return str(input.query);
    default: {
      const first = Object.values(input).find(
        (v) => typeof v === "string",
      ) as string | undefined;
      return first ? first.slice(0, 90) : "";
    }
  }
}

function toolOutputText(part: MessagePart): string {
  const content = part.state?.content;
  if (!content?.length) return "";
  return content.map((c) => c.text ?? "").filter(Boolean).join("\n");
}

function toolInputText(part: MessagePart): string | undefined {
  const input = part.state?.input;
  if (!input) return undefined;
  if (part.name === "write" && typeof input.content === "string") {
    return `${String(input.path ?? "")}\n───\n${input.content}`;
  }
  try {
    return JSON.stringify(input, null, 2);
  } catch {
    return String(input);
  }
}

export function FoundryTranscript({
  messages,
  working,
}: {
  messages: SessionMessage[];
  working?: boolean;
}) {
  const mapped: MeyTranscriptMessage[] = [];
  for (const msg of messages) {
    if (msg.type === "user") {
      mapped.push({
        id: msg.id,
        kind: "user",
        text: msg.text ?? "",
        files: (msg.files ?? [])
          .filter((f) => f.name || f.uri)
          .map((f) => ({
            name: f.name ?? f.uri?.split("/").pop() ?? "file",
          })),
      });
    } else if (msg.type === "assistant") {
      mapped.push({
        id: msg.id,
        kind: "assistant",
        parts: (() => {
          const out: MeyTranscriptPart[] = [];
          for (const part of msg.content ?? []) {
            if (part.type === "text" && part.text) {
              out.push({ type: "text", text: part.text });
            } else if (part.type === "reasoning" && part.text?.trim()) {
              out.push({ type: "reasoning", text: part.text });
            } else if (part.type === "tool") {
              out.push({
                type: "tool",
                tool: {
                  name: part.name ?? "tool",
                  brief: toolBrief(part),
                  status: part.state?.status ?? "completed",
                  input: toolInputText(part),
                  output: toolOutputText(part) || undefined,
                },
              });
            }
          }
          return out;
        })(),
      });
    } else if (msg.type === "synthetic" || msg.type === "system") {
      const text =
        msg.text ?? msg.content?.map((c) => c.text ?? "").join("") ?? "";
      if (text.trim()) {
        mapped.push({
          id: msg.id,
          kind: "muted",
          text,
          mutedLabel: `${msg.type} • ${msg.id}`,
        });
      }
    }
  }
  return <MeyTranscript messages={mapped} working={working} />;
}
