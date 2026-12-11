"use client";

import { type CSSProperties } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyMode, themeVarsFor } from "../brand/MeyMode";
import "./mey-console.css";

export type MeyConsoleSeverity = "info" | "warn" | "error";

export interface MeyConsoleRow {
  id: string;
  severity: MeyConsoleSeverity;
  message: string;
  /** Where it came from — layer id, line, template name. */
  source?: string;
  /** Fires on click (jump-to-source lands with the DSL). */
  onOpen?: () => void;
}

export interface MeyConsoleProps {
  /** Element brand — voices the strip. Falls back to MeyProvider. */
  element?: MeyElement;
  rows: MeyConsoleRow[];
  /** Counters shown in the strip header. Omit to derive them from `rows`. */
  counts?: Partial<Record<MeyConsoleSeverity, number>>;
  /** Strip header text. Empty string hides the header entirely (e.g. when
   * a surrounding tab already names the surface). */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyConsoleImplProps extends MeyConsoleProps {
  element: MeyElement;
}

/**
 * MeyConsole — the validation output strip.
 *
 * Severity-tinted rows with an optional source chip. Empty state reads as
 * "clean" rather than blank. Clicking a row fires `onOpen` (reserved for
 * jump-to-source).
 */
export function MeyConsole(props: MeyConsoleProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyConsole");
  const Impl = resolveMeyComponent<MeyConsoleImplProps>(element, "MeyConsole", MeyConsoleImpl);
  return <Impl {...props} element={element} />;
}

export function MeyConsoleImpl({
  element,
  rows,
  counts,
  label = "Console",
  className,
  style,
}: MeyConsoleImplProps) {
  const { mode } = useMeyMode();
  const theme = themeVarsFor(element, mode);
  const derived = rows.reduce(
    (acc, r) => ({ ...acc, [r.severity]: (acc[r.severity] ?? 0) + 1 }),
    { error: 0, warn: 0, info: 0 } as Record<MeyConsoleSeverity, number>,
  );
  return (
    <div
      data-mey-console
      data-element={element}
      role="log"
      aria-label={label}
      className={cn("mey-console", className)}
      style={{ ...theme, ...style }}
    >
      {label !== "" && (
        <div className="mey-console__strip">
          <span className="mey-console__title">{label}</span>
          <span className="mey-console__counts" aria-hidden="true">
            {(["error", "warn", "info"] as const).map((sev) => (
              <span key={sev} className={`mey-console__count mey-console__count--${sev}`}>
                {counts?.[sev] ?? derived[sev]} {sev}
              </span>
            ))}
          </span>
        </div>
      )}
      <div className="mey-console__rows">
        {rows.length === 0 ? (
          <p className="mey-console__empty">No messages.</p>
        ) : (
          rows.map((row) => (
            <button
              key={row.id}
              type="button"
              className={cn("mey-console__row", `mey-console__row--${row.severity}`)}
              onClick={row.onOpen}
              disabled={!row.onOpen}
            >
              <span className="mey-console__badge" aria-hidden="true">
                {row.severity === "error" ? "✕" : row.severity === "warn" ? "!" : "i"}
              </span>
              <span className="mey-console__message">{row.message}</span>
              {row.source && <span className="mey-console__source">{row.source}</span>}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
