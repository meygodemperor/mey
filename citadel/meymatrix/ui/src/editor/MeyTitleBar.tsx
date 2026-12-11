"use client";

import type { CSSProperties, ReactNode } from "react";
import { MeyIcon } from "../icons/MeyIcon";
import "./mey-title-bar.css";

export interface MeyTitleBarProps {
  /** Left group (layout menu, back/forward…). */
  lead?: ReactNode;
  /** Centered slot (command-center pill, workspace title…). */
  center?: ReactNode;
  /** Right group (layout toggles, gear…). */
  actions?: ReactNode;
  /** Accessible name for the banner landmark. Default "Title Bar". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyTitleBar — the editor window's top chrome bar: lead / center /
 * actions groups on a 35px strip. Presentational and server-safe;
 * compose the command pill and layout toggles from MeyButton/MeyIcon
 * (.mey-titlebar__btn is the standard toggle-button hook).
 */
export function MeyTitleBar({
  lead,
  center,
  actions,
  label = "Title Bar",
  className,
  style,
}: MeyTitleBarProps) {
  return (
    <header
      data-mey-titlebar
      aria-label={label}
      className={["mey-titlebar", className].filter(Boolean).join(" ")}
      style={style}
    >
      {lead && <div className="mey-titlebar__lead">{lead}</div>}
      <div className="mey-titlebar__center">{center}</div>
      {actions && <div className="mey-titlebar__actions">{actions}</div>}
    </header>
  );
}

export interface MeyTitleBarButtonProps {
  label: string;
  icon: ReactNode;
  pressed?: boolean;
  onClick?: () => void;
  title?: string;
}

/** Standard title-bar icon button (26px, pressed state = layout toggle on). */
export function MeyTitleBarButton({ label, icon, pressed, onClick, title }: MeyTitleBarButtonProps) {
  return (
    <button
      type="button"
      className="mey-titlebar__btn"
      aria-label={label}
      aria-pressed={pressed}
      title={title ?? label}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}

/** Back/forward chevron pair for the lead group. */
export function MeyTitleBarNav({ onBack, onForward }: { onBack?: () => void; onForward?: () => void }) {
  return (
    <>
      <MeyTitleBarButton
        label="Go Back"
        title="Go Back (Alt+Left)"
        icon={<MeyIcon name="chevronLeft" size={16} />}
        onClick={onBack}
      />
      <MeyTitleBarButton
        label="Go Forward"
        title="Go Forward (Alt+Right)"
        icon={<MeyIcon name="chevronRight" size={16} />}
        onClick={onForward}
      />
    </>
  );
}
