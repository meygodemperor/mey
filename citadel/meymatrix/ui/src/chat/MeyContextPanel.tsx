"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyContextPanelRawItem {
  id: string;
  label: string;
  timeLabel?: string;
  detail?: ReactNode;
}

export interface MeyContextPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  title?: ReactNode;
  /** Label/value rows for the details grid, in order. */
  rows: Array<[string, ReactNode]>;
  rawItems?: MeyContextPanelRawItem[];
  rawTitle?: string;
  exportLabel?: string;
  onExport?: () => void;
  onClose?: () => void;
  footer?: ReactNode;
}

export interface MeyContextPanelImplProps extends MeyContextPanelProps {
  element: MeyElement;
}

/**
 * MeyContextPanel — the session side-panel body: tab pill header,
 * two-column label/value details grid, and an expandable raw-items
 * list (e.g. raw messages with JSON detail). Generic over rows/items;
 * the app derives every value from its data.
 */
export function MeyContextPanel(props: MeyContextPanelProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyContextPanel");
  const Impl = resolveMeyComponent<MeyContextPanelImplProps>(element, "MeyContextPanel", MeyContextPanelImpl);
  return <Impl {...props} element={element} />;
}

function MeyContextPanelImpl({
  element, title = "Context", rows, rawItems, rawTitle = "Raw messages",
  exportLabel, onExport, onClose, footer, className, style, ...rest
}: MeyContextPanelImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      {...rest}
      className={["mey-context-panel", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      <div className="mey-context-panel__head">
        <span className="mey-context-panel__tab">
          {title}
          {onClose && (
            <button type="button" className="mey-context-panel__close" aria-label="Close panel" onClick={onClose}>×</button>
          )}
        </span>
      </div>
      <div className="mey-context-panel__body">
        <dl className="mey-context-panel__grid">
          {rows.map(([k, v]) => (
            <div key={k} className="mey-context-panel__cell">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {rawItems && (
          <>
            <div className="mey-context-panel__raw-head">
              <span>{rawTitle}</span>
              {onExport && exportLabel && (
                <button type="button" onClick={onExport}>{exportLabel}</button>
              )}
            </div>
            <div className="mey-context-panel__raw">
              {rawItems.map((item) => (
                <details key={item.id} className="mey-context-panel__raw-item">
                  <summary>
                    <span className="mey-context-panel__raw-label">{item.label}</span>
                    {item.timeLabel && <span className="mey-context-panel__raw-time">{item.timeLabel}</span>}
                  </summary>
                  {item.detail}
                </details>
              ))}
              {rawItems.length === 0 && <p className="mey-context-panel__empty">Nothing here yet.</p>}
            </div>
          </>
        )}
        {footer}
      </div>
    </div>
  );
}
