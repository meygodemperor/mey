import type { CSSProperties, ReactNode } from "react";
import "./mey-editor-tabs.css";

/** One open editor tab. */
export interface MeyEditorTab {
  id: string;
  label: string;
  /** Leading file icon node (16px box). */
  icon?: ReactNode;
  /** Unsaved changes — a dot replaces the close affordance. */
  dirty?: boolean;
  /** Pinned tabs always show close and never preview-replace. */
  pinned?: boolean;
}

export interface MeyEditorTabsProps {
  tabs: MeyEditorTab[];
  /** Active tab id (controlled). */
  activeId?: string;
  onSelect?: (id: string) => void;
  onClose?: (id: string) => void;
  /** Accessible name for the tablist. Default "Open Editors". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyEditorTabs — the editor tab strip (VS Code's editorGroup header).
 * A tab is two sibling buttons (activate + close) so no interactive
 * element ever nests inside another — the structural reason MeyTabs
 * cannot voice this surface. Close shows on the active tab and on
 * hover; a dirty tab shows a dot instead until hovered. Presentational
 * and server-safe. Slot tokens: --mey-editortabs-h/-bg/-active-bg/-ink/
 * -ink-active/-line/-active-border.
 */
export function MeyEditorTabs({
  tabs,
  activeId,
  onSelect,
  onClose,
  label = "Open Editors",
  className,
  style,
}: MeyEditorTabsProps) {
  return (
    <div
      data-mey-editortabs
      role="tablist"
      aria-label={label}
      className={["mey-editortabs", className].filter(Boolean).join(" ")}
      style={style}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <div
            key={tab.id}
            className="mey-editortabs__tab"
            data-active={active || undefined}
            data-dirty={tab.dirty || undefined}
            data-pinned={tab.pinned || undefined}
          >
            <button
              type="button"
              role="tab"
              aria-selected={active}
              title={tab.label}
              data-mey-editortabs-main={tab.id}
              className="mey-editortabs__main"
              onClick={() => onSelect?.(tab.id)}
            >
              {tab.icon != null && (
                <span className="mey-editortabs__icon" aria-hidden="true">
                  {tab.icon}
                </span>
              )}
              <span className="mey-editortabs__label">{tab.label}</span>
            </button>
            {onClose && (
              <button
                type="button"
                aria-label={`Close ${tab.label}`}
                title="Close (Ctrl+W)"
                data-mey-editortabs-close={tab.id}
                className="mey-editortabs__close"
                onClick={() => onClose(tab.id)}
              >
                <span className="mey-editortabs__dirty-dot" aria-hidden="true" />
                <span className="mey-editortabs__close-x" aria-hidden="true">
                  ×
                </span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
