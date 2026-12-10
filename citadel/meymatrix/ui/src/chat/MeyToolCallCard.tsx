"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyToolCallCardProps extends Omit<HTMLAttributes<HTMLDetailsElement>, "title"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Tool or subagent name, already display-ready. */
  title: string;
  /** Lifecycle state shown at the row end (running, completed, failed…). */
  status?: string;
  /** One-line brief in the row (task text, description) — ellipsised. */
  brief?: string;
  /** Expandable input payload, shown only when the row is opened. */
  input?: ReactNode;
  /** Expandable result payload, shown only when the row is opened. */
  result?: ReactNode;
}

export interface MeyToolCallCardImplProps extends MeyToolCallCardProps {
  element: MeyElement;
}

/**
 * MeyToolCallCard — one tool/subagent invocation as a single line, the way
 * modern agent apps present it: title, brief, and status on one row;
 * input and result stay hidden until the row is clicked open.
 */
export function MeyToolCallCard(props: MeyToolCallCardProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyToolCallCard");
  const Impl = resolveMeyComponent<MeyToolCallCardImplProps>(element, "MeyToolCallCard", MeyToolCallCardImpl);
  return <Impl {...props} element={element} />;
}

function MeyToolCallCardImpl({ element, title, status, brief, input, result, className, style, ...rest }: MeyToolCallCardImplProps) {
  const theme = useMeyElementTheme(element);
  const plate: CSSProperties = {
    border: "2px solid color-mix(in srgb, var(--mey-chat-ink) 55%, transparent)",
    borderRadius: "0.9rem",
    padding: "0.55rem 0.85rem",
    marginLeft: "1rem",
    marginRight: "1rem",
    maxWidth: "30rem",
    background: "var(--color-av-paper-2, var(--mey-chat-paper))",
    boxShadow: "2px 2px 0 0 var(--mey-chat-ink)",
  };
  return (
    <details
      {...rest}
      className={["mey-tool-card", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...plate, ...style }}
      data-mey-chat
      data-element={element}
    >
      <summary
        className="mey-tool-card__head [&::-webkit-details-marker]:hidden"
        style={{ display: "flex", alignItems: "center", gap: "0.6rem", cursor: "pointer", listStyle: "none" }}
      >
        <span className="mey-tool-card__title" style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
          {title}
        </span>
        {brief && (
          <span
            className="mey-tool-card__brief"
            style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, opacity: 0.75 }}
          >
            {brief}
          </span>
        )}
        {status && (
          <span
            className="mey-tool-card__status"
            style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, opacity: 0.9, whiteSpace: "nowrap", textTransform: "capitalize" }}
          >
            {status}
          </span>
        )}
      </summary>
      {(input || result) && (
        <div
          className="mey-tool-card__bodywrap"
          style={{ marginTop: "0.6rem", borderTop: "1px solid var(--mey-chat-line)", paddingTop: "0.6rem" }}
        >
          {input && (
            <>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", opacity: 0.6 }}>Input</p>
              <div className="mey-tool-card__body" style={{ fontSize: 12 }}>{input}</div>
            </>
          )}
          {result && (
            <>
              <p style={{ marginTop: input ? "0.6rem" : 0, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", opacity: 0.6 }}>Result</p>
              <div className="mey-tool-card__body" style={{ fontSize: 12 }}>{result}</div>
            </>
          )}
        </div>
      )}
    </details>
  );
}
