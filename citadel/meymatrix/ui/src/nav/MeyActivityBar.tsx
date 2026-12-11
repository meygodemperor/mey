"use client";

import type { CSSProperties, ReactNode } from "react";
import "./mey-activity-bar.css";

/** One activity-bar destination (a view switcher entry). */
export interface MeyActivityBarItem {
  id: string;
  /** Accessible name + hover label (icon-only rail, so this is the name). */
  label: string;
  /** Icon node (24px box — size/glyph choice is the app's). */
  icon: ReactNode;
  /** Count pill on the icon corner (source-control changes, problems…). */
  badge?: string | number;
}

export interface MeyActivityBarProps {
  items: MeyActivityBarItem[];
  /** Active item id (controlled). */
  value?: string;
  /** Initial active id (uncontrolled). */
  defaultValue?: string;
  onChange?: (id: string) => void;
  onSelect?: (id: string) => void;
  /** Bottom-of-rail slot (accounts, gear…). */
  footer?: ReactNode;
  /** Accessible name for the rail landmark. Default "Activity Bar". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyActivityBar — the 48px icon rail of an editor workbench (VS Code's
 * activity bar). Icon-only counterpart to MeyRailNav: the caller drives
 * `value` (which view is showing), icons are arbitrary nodes, and an
 * optional count badge rides the top-right corner. Presentational and
 * server-safe — selection state lives in the app. Slot tokens:
 * --mey-activitybar-w/-bg/-ink/-ink-active/-active-bg/-badge-bg/-badge-ink.
 */
export function MeyActivityBar({
  items,
  value,
  defaultValue,
  onChange,
  onSelect,
  footer,
  label = "Activity Bar",
  className,
  style,
}: MeyActivityBarProps) {
  const activeId = value ?? defaultValue;
  return (
    <nav
      data-mey-activitybar
      aria-label={label}
      className={["mey-activitybar", className].filter(Boolean).join(" ")}
      style={style}
    >
      <ul className="mey-activitybar__list">
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <li key={item.id}>
              <button
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "true" : undefined}
                data-mey-activitybar-item={item.id}
                data-active={isActive || undefined}
                className="mey-activitybar__item"
                onClick={() => {
                  onChange?.(item.id);
                  onSelect?.(item.id);
                }}
              >
                <span className="mey-activitybar__icon" aria-hidden="true">
                  {item.icon}
                </span>
                {item.badge !== undefined && (
                  <span className="mey-activitybar__badge" aria-hidden="true">
                    {item.badge}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {footer ? <div className="mey-activitybar__footer">{footer}</div> : null}
    </nav>
  );
}
