"use client";

import { useState, type HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyToolCall } from "./MeyToolCall";
import "./chat.css";

export interface MeyToolRunTool {
  /** Raw tool name as invoked (read, shell, execute, task…). */
  name: string;
  brief?: string;
  status?: string;
  input?: React.ReactNode;
  output?: React.ReactNode;
  /** Optional link rendered under the call (e.g. open subagent session). */
  href?: string;
  hrefLabel?: string;
}

export interface MeyToolRunProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** The run's tool calls, in order. The summary line derives from these. */
  tools: MeyToolRunTool[];
  defaultOpen?: boolean;
}

export interface MeyToolRunImplProps extends MeyToolRunProps {
  element: MeyElement;
}

const TOOL_DISPLAY: Record<string, string> = {
  read: "Read", write: "Write", edit: "Edit", shell: "Shell", bash: "Shell",
  execute: "Execute", grep: "Grep", glob: "Glob", task: "Task",
  webfetch: "Webfetch", websearch: "Websearch", skill: "Skill",
};

/** Display name for a raw tool invocation (`bash` reads as Shell, unknown
 * names capitalize). One registry so every transcript agrees. */
export function toolDisplayName(name?: string): string {
  if (!name) return "Tool";
  return TOOL_DISPLAY[name] ?? name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * MeyToolRun — one aggregated "Used N tools" line for a run of
 * consecutive tool calls, expandable to the individual MeyToolCall
 * rows. The summary (count + unique display names) derives from the
 * tools themselves. Pair with cross-message buffering in the app:
 * accumulate tool parts across consecutive assistant turns (reasoning
 * does not break a run; visible text does) and render one run.
 */
export function MeyToolRun(props: MeyToolRunProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyToolRun");
  const Impl = resolveMeyComponent<MeyToolRunImplProps>(element, "MeyToolRun", MeyToolRunImpl);
  return <Impl {...props} element={element} />;
}

function MeyToolRunImpl({ element, tools, defaultOpen = false, className, style, ...rest }: MeyToolRunImplProps) {
  const theme = useMeyElementTheme(element);
  const [open, setOpen] = useState(defaultOpen);
  if (tools.length === 0) return null;
  const names = [...new Set(tools.map((t) => toolDisplayName(t.name)))];
  const label = tools.length === 1 ? `Used 1 ${names[0]}` : `Used ${tools.length} ${names.join(", ")}`;
  return (
    <div
      {...rest}
      className={["mey-tool-run", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      <button type="button" className="mey-tool-run__line" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
        <span className="mey-tool-run__chevron" aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="mey-tool-run__list">
          {tools.map((tool, i) => (
            <div key={i} className="mey-tool-run__item">
              <MeyToolCall
                element={element}
                name={toolDisplayName(tool.name)}
                brief={tool.brief}
                status={tool.status ?? "completed"}
                input={tool.input}
                output={tool.output}
              />
              {tool.href && (
                <a href={tool.href} className="mey-tool-run__href">
                  {tool.hrefLabel ?? "Open"}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
