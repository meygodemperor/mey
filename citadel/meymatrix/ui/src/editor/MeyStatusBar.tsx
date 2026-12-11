import type { CSSProperties, ReactNode } from "react";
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
