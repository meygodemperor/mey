"use client";

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import "./mey-status-bar.css";

export interface MeyStatusBarProps {
  /** Left item group (branch, sync, problems…). */
  left?: ReactNode;
  /** Right item group (line/col, language, notifications…). */
  right?: ReactNode;
  /** Accessible name. Default "Status Bar". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyStatusBar — the bottom status strip of an editor frame (MeyEditorShell's
 * `statusbar` slot, or any fixed footer). Two flex groups; apps compose
 * items from `.mey-statusbar__item` / `.mey-statusbar__group` hooks.
 * Presentational and server-safe. Slot tokens:
 * --mey-statusbar-h/-bg/-ink/-hover-bg.
 */
export function MeyStatusBar({
  left,
  right,
  label = "Status Bar",
  className,
  style,
}: MeyStatusBarProps) {
  return (
    <div
      data-mey-statusbar
      role="status"
      aria-label={label}
      className={["mey-statusbar", className].filter(Boolean).join(" ")}
      style={style}
    >
      <div className="mey-statusbar__group">{left}</div>
      <div className="mey-statusbar__group mey-statusbar__group--right">{right}</div>
    </div>
  );
}

export interface MeyStatusBarItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Leading icon node. */
  icon?: ReactNode;
  children?: ReactNode;
}

/**
 * MeyStatusBarItem — one status-bar entry (icon + text, hover wash).
 * Renders a <button> when onClick is given, else a <span>.
 */
export function MeyStatusBarItem({ icon, children, ...rest }: MeyStatusBarItemProps) {
  const { onClick } = rest;
  const cls = "mey-statusbar__item";
  if (onClick) {
    return (
      <button type="button" className={cls} {...rest}>
        {icon}
        {children}
      </button>
    );
  }
  const { type: _type, ...spanRest } = rest;
  return (
    <span className={cls} {...spanRest}>
      {icon}
      {children}
    </span>
  );
}
