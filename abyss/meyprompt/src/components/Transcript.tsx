"use client";

import { MeyTranscript, toolDisplayName, type MeyTranscriptMessage, type MeyTranscriptPart } from "@meymatrix/ui";
import type { MessagePart, SessionMessage } from "@/lib/opencode";

export { toolDisplayName };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtTitleTime(ts: number) {
  const d = new Date(ts);
  const h24 = d.getHours();
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${h}:${String(d.getMinutes()).padStart(2, "0")} ${suffix}`;
}

export function toolBrief(part: MessagePart): string {
  const input = part.state?.input ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  switch (part.name) {
    case "read": return str(input.path) || str(input.file);
    case "write": return str(input.path) || str(input.file);
    case "edit": return str(input.path) || str(input.file);
    case "shell":
    case "bash": {
      const cmd = str(input.command);
      return cmd.split("\n")[0].slice(0, 90);
    }
    case "execute": return str(input.code).split("\n")[0].slice(0, 90);
    case "grep": return str(input.pattern) || str(input.query);
    case "glob": return str(input.pattern) || str(input.glob);
    case "task": return str(input.description) || str(input.subagent_type) || str(input.prompt).slice(0, 90);
    case "webfetch": return str(input.url);
    case "websearch": return str(input.query);
    default: {
      const first = Object.values(input).find((v) => typeof v === "string") as string | undefined;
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

function childSessionId(part: MessagePart): string | null {
  const meta = part.state?.metadata as Record<string, unknown> | undefined;
  const candidate = meta?.sessionID ?? meta?.sessionId;
  if (typeof candidate === "string" && candidate.startsWith("ses_")) return candidate;
  const hay = JSON.stringify({ m: part.state?.metadata, input: part.state?.input, output: toolOutputText(part) });
  const match = hay.match(/ses_[A-Za-z0-9_-]+/);
  if (match && (part.name === "task" || hay.includes("subagent"))) return match[0];
  return null;
}

/**
 * Adapter: OpenCode wire messages → kit MeyTranscriptMessage[].
 * Grouping, scroll, and rendering live in the kit (MeyTranscript);
 * only wire-shape mapping (briefs, input/output text, subagent
 * links) stays here.
 */
export function Transcript({ messages, working }: { messages: SessionMessage[]; working?: boolean }) {
  const mapped: MeyTranscriptMessage[] = [];
  for (const msg of messages) {
    if (msg.type === "user") {
      mapped.push({
        id: msg.id,
        kind: "user",
        text: msg.text ?? "",
        title: fmtTitleTime(msg.time.created),
        files: (msg.files ?? []).filter((f) => f.name || f.uri).map((f) => ({ name: f.name ?? f.uri?.split("/").pop() ?? "file" })),
      });
    } else if (msg.type === "assistant") {
      mapped.push({
        id: msg.id,
        kind: "assistant",
        title: fmtTitleTime(msg.time.created),
        parts: (() => {
          const out: MeyTranscriptPart[] = [];
          for (const part of msg.content ?? []) {
            if (part.type === "text" && part.text) out.push({ type: "text", text: part.text });
            else if (part.type === "reasoning" && part.text?.trim()) out.push({ type: "reasoning", text: part.text });
            else if (part.type === "tool") {
              const childId = part.name === "task" ? childSessionId(part) : null;
              out.push({
                type: "tool",
                tool: {
                  name: part.name ?? "tool",
                  brief: toolBrief(part),
                  status: part.state?.status ?? "completed",
                  input: toolInputText(part),
                  output: toolOutputText(part) || undefined,
                  href: childId ? `/session/${childId}` : undefined,
                  hrefLabel: childId ? "Open subagent session →" : undefined,
                },
              });
            }
          }
          return out;
        })(),
      });
    } else if (msg.type === "synthetic" || msg.type === "system") {
      const text = msg.text ?? msg.content?.map((c) => c.text ?? "").join("") ?? "";
      if (text.trim()) mapped.push({ id: msg.id, kind: "muted", text, mutedLabel: `${msg.type} • ${msg.id}` });
    }
    // idle / *-switched / unknown: dropped (kit transcript neither renders nor flushes them)
  }
  return <MeyTranscript messages={mapped} working={working} />;
}
