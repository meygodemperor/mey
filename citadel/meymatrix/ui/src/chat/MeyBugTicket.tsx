"use client";

import type { CSSProperties, HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export type MeyBugTicketStatus = "not_yet_completed" | "completed";
export type MeyBugTicketEnvironment = "dev" | "production";

export interface MeyBugTicketHistoryEntry {
  text: string;
  status?: MeyBugTicketStatus;
  environment?: MeyBugTicketEnvironment | null;
  at?: string;
}

export interface MeyBugTicketSubagentImage {
  src: string;
  caption?: string;
}

export interface MeyBugTicketSubagent {
  /** Display name, e.g. "Laptop subagent". */
  label?: string;
  /** The delegated task brief. */
  task?: string;
  /** Subagent lifecycle state (running, completed, failed…). */
  status?: string;
  /** What the subagent reported back. */
  result?: string;
  /** Laptop OpenCode session id, when known. */
  sessionID?: string;
  /** Screenshots from the subagent — rendered only in this subagent section. */
  images?: MeyBugTicketSubagentImage[];
}

export interface MeyBugTicketProps extends HTMLAttributes<HTMLDetailsElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Ticket id (bug-<uuid>) — the identity later updates fold into. */
  id?: string;
  /** Short bug summary. */
  title: string;
  /** Longer description / steps. */
  details?: string;
  /** Completion state. */
  status?: MeyBugTicketStatus;
  /** Where completion was verified: dev until deployed, production once live. */
  environment?: MeyBugTicketEnvironment | null;
  /** Free-form progress phase shown beside the status (filed, working…). */
  phase?: string;
  /** Latest update note from the agent. */
  note?: string;
  /** Update timeline, oldest first. */
  history?: MeyBugTicketHistoryEntry[];
  /** The subagent doing the fix (usually the laptop OpenCode). */
  subagent?: MeyBugTicketSubagent | null;
  /** Deploy-to-production action — render only when completed in dev. */
  onDeploy?: () => void;
  /** Open the subagent's own session (rendered when subagent.sessionID is set). */
  onOpenSubagent?: (sessionID: string) => void;
  style?: CSSProperties;
}

export interface MeyBugTicketImplProps extends MeyBugTicketProps {
  element: MeyElement;
}

/**
 * MeyBugTicket — a bug report as a living chat card: filed once, then the
 * same ticket updates in place as work proceeds (status, dev/production
 * verification, the subagent doing the fix). Click to expand the details,
 * timeline, and subagent record.
 */
export function MeyBugTicket(props: MeyBugTicketProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyBugTicket");
  const Impl = resolveMeyComponent<MeyBugTicketImplProps>(element, "MeyBugTicket", MeyBugTicketImpl);
  return <Impl {...props} element={element} />;
}

function MeyBugTicketImpl({
  element,
  id,
  title,
  details,
  status = "not_yet_completed",
  environment,
  phase,
  note,
  history,
  subagent,
  onDeploy,
  onOpenSubagent,
  className,
  style,
  ...rest
}: MeyBugTicketImplProps) {
  const theme = useMeyElementTheme(element);
  const completed = status === "completed";
  const statusLabel = completed
    ? environment
      ? `Completed · ${environment}`
      : "Completed"
    : "Not yet completed";
  const chipStyle: CSSProperties = {
    flexShrink: 0,
    fontSize: 11,
    fontWeight: 700,
    whiteSpace: "nowrap",
    borderRadius: 999,
    padding: "0.1rem 0.55rem",
    border: "1.5px solid var(--mey-chat-ink)",
    background: completed ? "var(--mey-chat-accent)" : "transparent",
    color: completed ? "#fff" : "var(--mey-chat-ink)",
  };
  return (
    <details
      {...rest}
      className={["mey-bug-ticket", className].filter(Boolean).join(" ")}
      style={{
        ...theme.vars,
        border: "2px solid var(--mey-chat-ink)",
        borderRadius: "1rem",
        padding: "0.7rem 0.95rem",
        background: "var(--color-av-paper-2, var(--mey-chat-paper))",
        boxShadow: "3px 3px 0 0 var(--mey-chat-accent)",
        ...style,
      }}
      data-mey-chat
      data-element={element}
      data-bug-id={id}
    >
      <summary
        className="[&::-webkit-details-marker]:hidden"
        style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.55rem", cursor: "pointer", listStyle: "none" }}
      >
        <span
          aria-hidden="true"
          style={{
            display: "grid",
            placeItems: "center",
            width: "1.55rem",
            height: "1.55rem",
            flexShrink: 0,
            borderRadius: "0.45rem",
            border: "2px solid var(--mey-chat-ink)",
            background: "var(--mey-chat-accent)",
            color: "#fff",
            fontWeight: 800,
            fontSize: 13,
          }}
        >
          {"!"}
        </span>
        <span style={{ flex: "1 1 55%", minWidth: "9rem", fontWeight: 700, fontSize: 14 }}>{title}</span>
        {phase && (
          <span style={{ fontSize: 11, fontWeight: 600, opacity: 0.7, whiteSpace: "nowrap", textTransform: "capitalize", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", flex: "0 1 auto" }}>{phase}</span>
        )}
        <span style={chipStyle}>{statusLabel}</span>
      </summary>
      <div style={{ marginTop: "0.65rem", borderTop: "1px solid var(--mey-chat-line)", paddingTop: "0.65rem" }}>
        {onDeploy && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              onDeploy();
            }}
            style={{
              marginBottom: "0.65rem",
              borderRadius: 999,
              border: "2px solid var(--mey-chat-ink)",
              background: "var(--mey-chat-accent)",
              color: "#fff",
              fontWeight: 700,
              fontSize: 13,
              padding: "0.35rem 0.85rem",
              boxShadow: "2px 2px 0 0 var(--mey-chat-ink)",
              cursor: "pointer",
            }}
          >
            Deploy to production
          </button>
        )}
        {details && <p style={{ whiteSpace: "pre-wrap", fontSize: 14 }}>{details}</p>}
        {note && (
          <p
            style={{
              marginTop: details ? "0.6rem" : 0,
              borderLeft: "3px solid var(--mey-chat-accent)",
              paddingLeft: "0.7rem",
              fontSize: 13,
              opacity: 0.9,
              whiteSpace: "pre-wrap",
            }}
          >
            {note}
          </p>
        )}
        {history && history.length > 0 && (
          <ul style={{ marginTop: "0.6rem", paddingLeft: "1.1rem", listStyle: "disc", fontSize: 12.5 }}>
            {history.map((entry, i) => (
              <li key={i} style={{ marginTop: i ? "0.3rem" : 0 }}>
                {entry.text}
                {(entry.status || entry.environment) && (
                  <span style={{ opacity: 0.6 }}>
                    {" "}
                    — {[entry.status, entry.environment].filter(Boolean).join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {subagent && (
          <div
            style={{
              marginTop: "0.7rem",
              border: "1.5px solid var(--mey-chat-line)",
              borderRadius: "0.8rem",
              padding: "0.6rem 0.8rem",
            }}
          >
            <p style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: 12, fontWeight: 800, letterSpacing: "0.05em", textTransform: "uppercase" }}>
              {subagent.label ?? "Subagent"}
              {subagent.status && (
                <span style={{ ...chipStyle, background: "transparent", color: "var(--mey-chat-ink)" }}>{subagent.status}</span>
              )}
            </p>
            {subagent.task && <p style={{ marginTop: "0.35rem", fontSize: 13, whiteSpace: "pre-wrap" }}>{subagent.task}</p>}
            {subagent.result && (
              <p style={{ marginTop: "0.35rem", fontSize: 13, whiteSpace: "pre-wrap", opacity: 0.85 }}>{subagent.result}</p>
            )}
            {subagent.images && subagent.images.length > 0 && (
              <div style={{ marginTop: "0.5rem", display: "grid", gap: "0.5rem" }}>
                {/* Only the latest capture exhibits in the ticket section. */}
                {subagent.images.slice(-1).map((image, i) => (
                  <figure key={i} style={{ margin: 0 }}>
                    <img
                      src={image.src}
                      alt={image.caption ?? "Subagent screenshot"}
                      style={{
                        display: "block",
                        width: "100%",
                        maxHeight: "18rem",
                        objectFit: "contain",
                        borderRadius: "0.7rem",
                        border: "1.5px solid var(--mey-chat-line)",
                        background: "#fff",
                      }}
                    />
                    {image.caption && <figcaption style={{ marginTop: "0.25rem", fontSize: 11, opacity: 0.65 }}>{image.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
            {subagent.sessionID && onOpenSubagent && (
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  onOpenSubagent(subagent.sessionID as string);
                }}
                style={{
                  marginTop: "0.5rem",
                  borderRadius: 999,
                  border: "2px solid var(--mey-chat-ink)",
                  background: "var(--mey-chat-accent)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 12,
                  padding: "0.3rem 0.8rem",
                  boxShadow: "2px 2px 0 0 var(--mey-chat-ink)",
                  cursor: "pointer",
                }}
              >
                Open subagent session
              </button>
            )}
            {subagent.sessionID && (
              <p style={{ marginTop: "0.35rem", fontFamily: "monospace", fontSize: 11, opacity: 0.6 }}>{subagent.sessionID}</p>
            )}
          </div>
        )}
        {id && <p style={{ marginTop: "0.55rem", fontFamily: "monospace", fontSize: 11, opacity: 0.55 }}>{id}</p>}
      </div>
    </details>
  );
}
