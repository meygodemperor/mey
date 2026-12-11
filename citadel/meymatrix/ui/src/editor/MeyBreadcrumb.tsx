"use client";

import type { CSSProperties, ReactNode } from "react";
import { MeyIcon } from "../icons/MeyIcon";
import "./mey-breadcrumb.css";

/** One path segment (folder, file, symbol…). */
export interface MeyBreadcrumbItem {
  id: string;
  label: string;
  /** Leading icon node (16px box). */
  icon?: ReactNode;
  /** Click handler — omit for a static segment. Last item is always active. */
  onSelect?: () => void;
}

export interface MeyBreadcrumbProps {
  items: MeyBreadcrumbItem[];
  /** Accessible name. Default "Breadcrumbs". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyBreadcrumb — the path strip under the editor tabs (folders › file ›
 * symbol). The last segment renders active; earlier segments are buttons
 * when they carry onSelect. Presentational and server-safe.
 */
export function MeyBreadcrumb({ items, label = "Breadcrumbs", className, style }: MeyBreadcrumbProps) {
  return (
    <nav
      data-mey-breadcrumb
      aria-label={label}
      className={["mey-breadcrumb", className].filter(Boolean).join(" ")}
      style={style}
    >
      {items.map((item, i) => {
        const last = i === items.length - 1;
        const content = (
          <>
            {item.icon != null && (
              <span className="mey-breadcrumb__icon" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
          </>
        );
        return (
          <span key={item.id} className="inline-flex items-center gap-0.5">
            {i > 0 && (
              <span className="mey-breadcrumb__sep" aria-hidden="true">
                <MeyIcon name="chevronRight" size={12} />
              </span>
            )}
            {item.onSelect && !last ? (
              <button type="button" className="mey-breadcrumb__item" onClick={item.onSelect}>
                {content}
              </button>
            ) : (
              <span className="mey-breadcrumb__item" data-active={last || undefined} aria-current={last ? "true" : undefined}>
                {content}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
