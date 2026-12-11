"use client";

import type { ReactNode } from "react";
import { MeyMarkdown, MeyToolRun, toolDisplayName, type MeyToolRunTool } from "@meymatrix/ui";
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

function toolInputText(part: MessagePart): ReactNode {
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

function toRunTool(part: MessagePart): MeyToolRunTool {
  const childId = part.name === "task" ? childSessionId(part) : null;
  return {
    name: part.name ?? "tool",
    brief: toolBrief(part),
    status: part.state?.status ?? "completed",
    input: toolInputText(part),
    output: toolOutputText(part) || undefined,
    href: childId ? `/session/${childId}` : undefined,
    hrefLabel: childId ? "Open subagent session →" : undefined,
  };
}

/**
 * The session transcript with cross-turn tool aggregation: consecutive
 * assistant messages carrying only reasoning + tools merge into ONE
 * "Used N tools" run (MeyToolRun). Visible text, user messages, and
 * synthetic/system lines flush the run. Invisible switch/idle
 * messages neither render nor flush.
 */
export function Transcript({ messages }: { messages: SessionMessage[] }) {
  const nodes: ReactNode[] = [];
  let pendingTools: MessagePart[] = [];
  let pendingReasoning: string[] = [];

  const flush = () => {
    if (pendingReasoning.length) {
      nodes.push(
        <details key={`reason-${nodes.length}`} className="oc-reasoning">
          <summary>Reasoning</summary>
          <div style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{pendingReasoning.join("\n\n")}</div>
        </details>,
      );
      pendingReasoning = [];
    }
    if (pendingTools.length) {
      nodes.push(<MeyToolRun key={`run-${nodes.length}`} tools={pendingTools.map(toRunTool)} />);
      pendingTools = [];
    }
  };

  messages.forEach((msg) => {
    if (msg.type === "user") {
      flush();
      const files = (msg.files ?? []).filter((f) => f.name || f.uri);
      nodes.push(
        <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <div className="oc-user-bubble" title={fmtTitleTime(msg.time.created)}>
            {files.length > 0 && (
              <div className="oc-user-files">
                {files.map((f, i) => (
                  <span key={i} className="oc-file-chip">{f.name ?? f.uri?.split("/").pop() ?? "file"}</span>
                ))}
              </div>
            )}
            {msg.text}
          </div>
        </div>,
      );
      return;
    }
    if (msg.type === "assistant") {
      for (const part of msg.content ?? []) {
        if (part.type === "tool") {
          pendingTools.push(part);
        } else if (part.type === "reasoning") {
          if (part.text?.trim()) pendingReasoning.push(part.text);
        } else if (part.type === "text" && part.text) {
          flush();
          nodes.push(<MeyMarkdown key={`${msg.id}-t-${nodes.length}`} text={part.text} />);
        }
      }
      return;
    }
    if (msg.type === "synthetic" || msg.type === "system") {
      flush();
      const text = msg.text ?? msg.content?.map((c) => c.text ?? "").join("") ?? "";
      if (text.trim()) {
        nodes.push(<div key={msg.id} className="oc-synthetic" title={`${msg.type} • ${msg.id}`}>{text}</div>);
      }
      return;
    }
    // idle / *-switched / unknown: neither render nor flush.
  });
  flush();

  return <div className="oc-transcript">{nodes}</div>;
}
