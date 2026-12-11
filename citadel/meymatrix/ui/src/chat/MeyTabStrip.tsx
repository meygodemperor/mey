"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyTabStripTab {
  id: string;
  title: string;
}

export interface MeyTabStripProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  tabs: MeyTabStripTab[];
  activeId?: string | null;
  hrefFor: (id: string) => string;
  onClose?: (id: string) => void;
  newHref?: string;
  newLabel?: string;
  /** Leading icon actions (home/search/settings…). */
  leading?: ReactNode;
  /** Trailing slot (connection status, account…). */
  trailing?: ReactNode;
}

export interface MeyTabStripImplProps extends MeyTabStripProps {
  element: MeyElement;
}

/**
 * MeyTabStrip — the thin top tab bar of an agent app: leading icon
 * actions, open-document pills (chip letter + title + close), a "+"
 * new-item link, and a trailing slot. Horizontally scrollable where
 * the strip overflows (phones keep every control reachable).
 */
export function MeyTabStrip(props: MeyTabStripProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTabStrip");
  const Impl = resolveMeyComponent<MeyTabStripImplProps>(element, "MeyTabStrip", MeyTabStripImpl);
  return <Impl {...props} element={element} />;
}

function MeyTabStripImpl({
  element, tabs, activeId, hrefFor, onClose, newHref, newLabel = "New", leading, trailing, className, style, ...rest
}: MeyTabStripImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      {...rest}
      className={["mey-tab-strip", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      {leading}
      {tabs.map((t) => (
        <span key={t.id} className="mey-tab-strip__tab" data-active={t.id === activeId || undefined}>
          <a href={hrefFor(t.id)} className="mey-tab-strip__link">
            <span className="mey-tab-strip__chip" aria-hidden="true">
              {(t.title || "?").trim().charAt(0).toUpperCase()}
            </span>
            <span className="mey-tab-strip__label">{t.title}</span>
          </a>
          {onClose && (
            <button type="button" className="mey-tab-strip__close" aria-label={`Close ${t.title}`} onClick={() => onClose(t.id)}>×</button>
          )}
        </span>
      ))}
      {newHref && (
        <a href={newHref} className="mey-tab-strip__new" aria-label={newLabel} title={newLabel}>
          +
        </a>
      )}
      {trailing && <span className="mey-tab-strip__trailing">{trailing}</span>}
    </div>
  );
}
