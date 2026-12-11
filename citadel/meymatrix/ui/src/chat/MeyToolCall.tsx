"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export type MeyToolCallStatus = "pending" | "running" | "completed" | "error" | string;

export interface MeyToolCallProps extends Omit<HTMLAttributes<HTMLDetailsElement>, "title"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Tool name as invoked (read, bash, task, webfetch…). */
  name: string;
  /** One-line human brief (file path, command head, task text…). */
  brief?: string;
  status?: MeyToolCallStatus;
  /** Invocation payload — string renders in a mono block. */
  input?: ReactNode;
  /** Tool output — string renders in a mono block. */
  output?: ReactNode;
  defaultOpen?: boolean;
}

export interface MeyToolCallImplProps extends MeyToolCallProps {
  element: MeyElement;
}

/**
 * MeyToolCall — one agent tool invocation: `name + brief + status` on a
 * single row, input and output unfolded on demand. The polymorphic
 * renderer behind transcript tool cards (read/edit/bash/grep/task…);
 * group consecutive calls into a "Used N tools" line in the app.
 */
export function MeyToolCall(props: MeyToolCallProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyToolCall");
  const Impl = resolveMeyComponent<MeyToolCallImplProps>(element, "MeyToolCall", MeyToolCallImpl);
  return <Impl {...props} element={element} />;
}

function block(value: ReactNode) {
  return typeof value === "string" ? <pre className="mey-tool-call__pre">{value}</pre> : value;
}

function MeyToolCallImpl({ element, name, brief, status = "completed", input, output, defaultOpen, className, style, ...rest }: MeyToolCallImplProps) {
  const theme = useMeyElementTheme(element);
  const tone = status === "error" || status === "failed" ? "error" : status === "running" ? "running" : "done";
  return (
    <details
      {...rest}
      open={defaultOpen}
      className={["mey-tool-call", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
      data-status={tone}
    >
      <summary className="mey-tool-call__head">
        <span className="mey-tool-call__dot" aria-hidden="true" />
        <span className="mey-tool-call__name">{name}</span>
        {brief && <span className="mey-tool-call__brief">{brief}</span>}
        <span className="mey-tool-call__status">{status}</span>
        <span className="mey-tool-call__chevron" aria-hidden="true">▸</span>
      </summary>
      {(input !== undefined || output !== undefined) && (
        <div className="mey-tool-call__body">
          {input !== undefined && (
            <div className="mey-tool-call__section">
              <div className="mey-tool-call__label">Input</div>
              {block(input)}
            </div>
          )}
          {output !== undefined && (
            <div className="mey-tool-call__section">
              <div className="mey-tool-call__label">Output</div>
              {block(output)}
            </div>
          )}
        </div>
      )}
    </details>
  );
}
