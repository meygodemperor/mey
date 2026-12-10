"use client";

import type { CSSProperties, HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyActionButton } from "../components/MeyActionButton";
import "./chat.css";

export interface MeySessionRowProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect" | "title"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Session title, one line. */
  title: string;
  /** Secondary line (relative time, directory…). */
  meta?: string;
  /** Active plates take the accent hard shadow. */
  active?: boolean;
  /** Select handler for the row body. */
  onSelect?: () => void;
  /** Delete handler — renders the armed-confirm delete affordance. */
  onDelete?: () => void;
  /** When set, the delete button asks once more before firing onDelete. */
  confirmDelete?: boolean;
  style?: CSSProperties;
}

export interface MeySessionRowImplProps extends MeySessionRowProps {
  element: MeyElement;
}

/** MeySessionRow — one conversation in a sessions list, as a plate. */
export function MeySessionRow(props: MeySessionRowProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeySessionRow");
  const Impl = resolveMeyComponent<MeySessionRowImplProps>(element, "MeySessionRow", MeySessionRowImpl);
  return <Impl {...props} element={element} />;
}

function MeySessionRowImpl({ element, title, meta, active, onSelect, onDelete, confirmDelete, className, style, ...rest }: MeySessionRowImplProps) {
  const theme = useMeyElementTheme(element);
  const classes = ["mey-session-row", active ? "mey-session-row--active" : "", className].filter(Boolean).join(" ");
  return (
    <div
      {...rest}
      className={classes}
      style={{
        ...theme.vars,
        /* Plate essentials inline — margins/borders must survive any cascade. */
        border: "2px solid var(--mey-chat-ink)",
        borderRadius: "1rem",
        marginBottom: "0.85rem",
        background: active
          ? "color-mix(in srgb, var(--mey-chat-accent) 9%, var(--color-av-paper-2, var(--mey-chat-paper)))"
          : "var(--color-av-paper-2, var(--mey-chat-paper))",
        boxShadow: active ? "4px 4px 0 0 var(--mey-chat-accent)" : "3px 3px 0 0 var(--mey-chat-ink)",
        ...style,
      }}
      data-mey-chat
      data-element={element}
      data-active={active ? "true" : undefined}
    >
      <button
        type="button"
        className="mey-session-row__main"
        style={{ paddingLeft: "1.4rem", paddingRight: "0.9rem", paddingTop: "1rem", paddingBottom: "1rem" }}
        onClick={onSelect}
        title={title}
      >
        <span className="mey-session-row__title">{title}</span>
        {meta && <span className="mey-session-row__meta">{meta}</span>}
      </button>
      {onDelete && (
        <span className="mey-session-row__delete" style={{ paddingRight: "1rem", paddingLeft: "0.35rem" }}>
          {confirmDelete ? (
            <MeyActionButton element={element} icon="x" label={`Confirm delete ${title}`} text="Delete?" size="sm" onClick={onDelete} />
          ) : (
            <MeyActionButton element={element} icon="x" label={`Delete ${title}`} size="sm" onClick={onDelete} />
          )}
        </span>
      )}
    </div>
  );
}
