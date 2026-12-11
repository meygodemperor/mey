"use client";

import type { HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export type MeyTodoStatus = "pending" | "in_progress" | "completed";

export interface MeyTodoItem {
  content: string;
  status: MeyTodoStatus;
  priority?: string;
}

export interface MeyTodoPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  todos: MeyTodoItem[];
  title?: string;
}

export interface MeyTodoPanelImplProps extends MeyTodoPanelProps {
  element: MeyElement;
}

const GLYPH: Record<MeyTodoStatus, string> = { completed: "✓", in_progress: "◐", pending: "○" };

/**
 * MeyTodoPanel — the session task list (todo tool output): one row per
 * item with status glyph, dimmed strikethrough-feel when completed.
 * Counts in the header are derived from the items, never typed twice.
 */
export function MeyTodoPanel(props: MeyTodoPanelProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTodoPanel");
  const Impl = resolveMeyComponent<MeyTodoPanelImplProps>(element, "MeyTodoPanel", MeyTodoPanelImpl);
  return <Impl {...props} element={element} />;
}

function MeyTodoPanelImpl({ element, todos, title, className, style, ...rest }: MeyTodoPanelImplProps) {
  const theme = useMeyElementTheme(element);
  const done = todos.filter((t) => t.status === "completed").length;
  return (
    <div
      {...rest}
      className={["mey-todo-panel", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      <div className="mey-todo-panel__head">
        <span>{title ?? "Todos"}</span>
        <span className="mey-todo-panel__count">{done}/{todos.length} done</span>
      </div>
      <ul className="mey-todo-panel__list">
        {todos.map((t, i) => (
          <li key={i} className={`mey-todo-panel__item is-${t.status}`}>
            <span className="mey-todo-panel__glyph" aria-hidden="true">{GLYPH[t.status] ?? "○"}</span>
            <span className="mey-todo-panel__text">{t.content}</span>
            {t.priority && <span className="mey-todo-panel__priority">{t.priority}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
