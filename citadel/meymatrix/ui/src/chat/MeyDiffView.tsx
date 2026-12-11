"use client";

import { useMemo, type HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyDiffViewProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Unified diff text (`---`/`+++`/`@@` hunks). */
  diff: string;
  /** Optional file label shown in the header bar. */
  title?: string;
  /** Cap rendered rows (head/tail kept). */
  maxLines?: number;
}

export interface MeyDiffViewImplProps extends MeyDiffViewProps {
  element: MeyElement;
}

/**
 * MeyDiffView — a unified diff rendered line by line: additions and
 * deletions take the theme's success/danger washes, hunk headers and
 * file headers sit muted in mono. Input is plain diff text, so any
 * producer (session diff endpoint, VCS status) feeds it directly.
 */
export function MeyDiffView(props: MeyDiffViewProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyDiffView");
  const Impl = resolveMeyComponent<MeyDiffViewImplProps>(element, "MeyDiffView", MeyDiffViewImpl);
  return <Impl {...props} element={element} />;
}

type LineKind = "add" | "del" | "hunk" | "head" | "context";

function classify(line: string): LineKind {
  if (line.startsWith("@@")) return "hunk";
  if (line.startsWith("diff --git") || line.startsWith("---") || line.startsWith("+++") || line.startsWith("index ")) return "head";
  if (line.startsWith("+")) return "add";
  if (line.startsWith("-")) return "del";
  return "context";
}

function MeyDiffViewImpl({ element, diff, title, maxLines = 400, className, style, ...rest }: MeyDiffViewImplProps) {
  const theme = useMeyElementTheme(element);
  const lines = useMemo(() => {
    const all = diff.split("\n");
    if (all.length <= maxLines) return all;
    const head = Math.floor(maxLines / 2);
    return [...all.slice(0, head), `… ${all.length - maxLines} lines omitted …`, ...all.slice(all.length - (maxLines - head))];
  }, [diff, maxLines]);

  return (
    <div
      {...rest}
      className={["mey-diff-view", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      {title && <div className="mey-diff-view__title">{title}</div>}
      <div className="mey-diff-view__body" role="table" aria-label={title ?? "Diff"}>
        {lines.map((line, i) => (
          <div key={i} className={`mey-diff-view__line mey-diff-view__line--${classify(line)}`} role="row">
            <span className="mey-diff-view__sign" aria-hidden="true">
              {line.startsWith("+") && !line.startsWith("+++") ? "+" : line.startsWith("-") && !line.startsWith("---") ? "−" : ""}
            </span>
            <code>{line || " "}</code>
          </div>
        ))}
      </div>
    </div>
  );
}
