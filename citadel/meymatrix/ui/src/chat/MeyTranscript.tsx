"use client";

import { useEffect, useRef, type HTMLAttributes, type ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyMarkdown } from "./MeyMarkdown";
import { MeyToolRun, type MeyToolRunTool } from "./MeyToolRun";
import { MeyWorkingIndicator } from "./MeyWorkingIndicator";
import "./chat.css";

export interface MeyTranscriptPart {
  type: "text" | "reasoning" | "tool";
  text?: string;
  /** Tool payload for type:"tool" (brief/status/input/output pre-rendered by the app adapter). */
  tool?: MeyToolRunTool;
}

export interface MeyTranscriptMessage {
  id: string;
  kind: "user" | "assistant" | "muted";
  /** user/muted body text */
  text?: string;
  /** user attachment chips */
  files?: Array<{ name: string }>;
  /** assistant parts, in order */
  parts?: MeyTranscriptPart[];
  /** deterministic timestamp title (app supplies; never locale-formatted here) */
  title?: string;
  /** muted-line prefix, e.g. `synthetic • msg_…` */
  mutedLabel?: string;
}

export interface MeyTranscriptProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  messages: MeyTranscriptMessage[];
  /** Show the working indicator under the latest turn. */
  working?: boolean;
  workingLabel?: string;
}

export interface MeyTranscriptImplProps extends MeyTranscriptProps {
  element: MeyElement;
}

/**
 * MeyTranscript — the agent conversation surface: user bubbles right,
 * assistant markdown left, reasoning collapsed, and tool calls
 * aggregated across consecutive assistant turns into single
 * "Used N tools" runs (visible text flushes a run; reasoning does
 * not; muted/invisible turns neither render nor flush). Owns its
 * scroll container: sticks to the bottom while reading the tail and
 * offers Jump-to-latest when scrolled up.
 *
 * Apps adapt their wire format into MeyTranscriptMessage[] (tool
 * briefs/inputs/outputs pre-rendered by the adapter); grouping,
 * scroll, and rendering live here once.
 */
export function MeyTranscript(props: MeyTranscriptProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTranscript");
  const Impl = resolveMeyComponent<MeyTranscriptImplProps>(element, "MeyTranscript", MeyTranscriptImpl);
  return <Impl {...props} element={element} />;
}

function MeyTranscriptImpl({ element, messages, working = false, workingLabel, className, style, ...rest }: MeyTranscriptImplProps) {
  const theme = useMeyElementTheme(element);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, working]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  const nodes: ReactNode[] = [];
  let pendingTools: MeyToolRunTool[] = [];
  let pendingReasoning: string[] = [];

  const flush = () => {
    if (pendingReasoning.length) {
      nodes.push(
        <details key={`reason-${nodes.length}`} className="mey-transcript__reasoning">
          <summary>Reasoning</summary>
          <div className="mey-transcript__reasoning-body">{pendingReasoning.join("\n\n")}</div>
        </details>,
      );
      pendingReasoning = [];
    }
    if (pendingTools.length) {
      nodes.push(<MeyToolRun key={`run-${nodes.length}`} element={element} tools={pendingTools} />);
      pendingTools = [];
    }
  };

  for (const msg of messages) {
    if (msg.kind === "user") {
      flush();
      nodes.push(
        <div key={msg.id} className="mey-transcript__user-row">
          <div className="mey-transcript__user-bubble" title={msg.title}>
            {msg.files && msg.files.length > 0 && (
              <div className="mey-transcript__files">
                {msg.files.map((f, i) => (
                  <span key={i} className="mey-transcript__file-chip">{f.name}</span>
                ))}
              </div>
            )}
            {msg.text}
          </div>
        </div>,
      );
      continue;
    }
    if (msg.kind === "muted") {
      flush();
      if (msg.text?.trim()) {
        nodes.push(
          <div key={msg.id} className="mey-transcript__muted" title={msg.mutedLabel ?? msg.title}>
            {msg.text}
          </div>,
        );
      }
      continue;
    }
    for (const part of msg.parts ?? []) {
      if (part.type === "tool" && part.tool) {
        pendingTools.push(part.tool);
      } else if (part.type === "reasoning") {
        if (part.text?.trim()) pendingReasoning.push(part.text);
      } else if (part.type === "text" && part.text) {
        flush();
        nodes.push(<MeyMarkdown key={`${msg.id}-${nodes.length}`} element={element} text={part.text} />);
      }
    }
  }
  flush();

  return (
    <div
      {...rest}
      className={["mey-transcript", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      <div className="mey-transcript__scroll" ref={scrollRef} onScroll={onScroll}>
        <div className="mey-transcript__column">
          {nodes}
          {working && (
            <div className="mey-transcript__working">
              <MeyWorkingIndicator element={element} label={workingLabel} />
            </div>
          )}
        </div>
      </div>
      <JumpToLatest scrollRef={scrollRef} stickRef={stickRef} />
    </div>
  );
}

function JumpToLatest({ scrollRef, stickRef }: { scrollRef: React.RefObject<HTMLDivElement | null>; stickRef: React.RefObject<boolean> }) {
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    const btn = btnRef.current;
    if (!el || !btn) return;
    const update = () => {
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      btn.style.display = nearBottom ? "none" : "flex";
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, [scrollRef]);
  return (
    <button
      ref={btnRef}
      type="button"
      className="mey-transcript__jump"
      style={{ display: "none" }}
      onClick={() => {
        const el = scrollRef.current;
        if (el) { el.scrollTop = el.scrollHeight; stickRef.current = true; }
      }}
    >
      Jump to latest
    </button>
  );
}
