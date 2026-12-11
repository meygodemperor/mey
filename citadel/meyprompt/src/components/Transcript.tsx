"use client";

import { Fragment, useState, type ReactNode } from "react";
import Link from "next/link";
import { MeyMarkdown, MeyToolCall } from "@meymatrix/ui";
import type { MessagePart, SessionMessage } from "@/lib/opencode";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtTitleTime(ts: number) {
  const d = new Date(ts);
  const h24 = d.getHours();
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${h}:${String(d.getMinutes()).padStart(2, "0")} ${suffix}`;
}

const TOOL_DISPLAY: Record<string, string> = {
  read: "Read", write: "Write", edit: "Edit", shell: "Shell", bash: "Shell",
  execute: "Execute", grep: "Grep", glob: "Glob", task: "Task",
  webfetch: "Webfetch", websearch: "Websearch", skill: "Skill",
};
export function toolDisplayName(name?: string): string {
  if (!name) return "Tool";
  return TOOL_DISPLAY[name] ?? name.charAt(0).toUpperCase() + name.slice(1);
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
    return [{ type: "path", text: `${String(input.path ?? "")}\n───` }, { type: "content", text: input.content }]
      .map((s) => s.text)
      .join("\n");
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

function UsedLine({ parts }: { parts: MessagePart[] }) {
  const [open, setOpen] = useState(false);
  const names = [...new Set(parts.map((p) => toolDisplayName(p.name)))];
  const label = parts.length === 1
    ? `Used 1 ${names[0]}`
    : `Used ${parts.length} ${names.join(", ")}`;
  return (
    <div>
      <button type="button" className="oc-used-line" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
        <span aria-hidden="true" style={{ fontSize: 10 }}>{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="oc-used-tools">
          {parts.map((part, i) => {
            const childId = childSessionId(part);
            return (
              <Fragment key={part.id ?? i}>
                <MeyToolCall
                  name={toolDisplayName(part.name)}
                  brief={toolBrief(part)}
                  status={part.state?.status ?? "completed"}
                  input={toolInputText(part)}
                  output={toolOutputText(part) || undefined}
                />
                {childId && part.name === "task" && (
                  <Link href={`/session/${childId}`} className="oc-used-line" style={{ textDecoration: "none" }}>
                    Open subagent session →
                  </Link>
                )}
              </Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AssistantTurn({ message }: { message: SessionMessage }) {
  const parts = message.content ?? [];
  const nodes: ReactNode[] = [];
  let buffer: MessagePart[] = [];
  const flush = () => {
    if (buffer.length) {
      nodes.push(<UsedLine key={`used-${nodes.length}`} parts={buffer} />);
      buffer = [];
    }
  };
  parts.forEach((part, pi) => {
    if (part.type === "tool") { buffer.push(part); return; }
    flush();
    if (part.type === "text" && part.text) {
      nodes.push(<MeyMarkdown key={`t-${pi}`} text={part.text} />);
    } else if (part.type === "reasoning" && part.text?.trim()) {
      nodes.push(
        <details key={`r-${pi}`} className="oc-reasoning">
          <summary>Reasoning</summary>
          <div style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{part.text}</div>
        </details>,
      );
    }
  });
  flush();
  return <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>{nodes}</div>;
}

/** The session transcript: user bubbles right, assistant markdown left,
 * tool calls grouped into expandable "Used N tools" lines. */
export function Transcript({ messages }: { messages: SessionMessage[] }) {
  return (
    <div className="oc-transcript">
      {messages.map((msg) => {
        if (msg.type === "user") {
          const files = (msg.files ?? []).filter((f) => f.name || f.uri);
          return (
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
            </div>
          );
        }
        if (msg.type === "assistant") {
          return <AssistantTurn key={msg.id} message={msg} />;
        }
        if (msg.type === "synthetic" || msg.type === "system") {
          const text = msg.text ?? msg.content?.map((c) => c.text ?? "").join("") ?? "";
          if (!text.trim()) return null;
          return <div key={msg.id} className="oc-synthetic" title={`${msg.type} • ${msg.id}`}>{text}</div>;
        }
        return null;
      })}
    </div>
  );
}
