"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./mey-menu.css";

/** One menu entry, or a separator when `separator` is true. */
export interface MeyMenuItem {
  id: string;
  label?: string;
  icon?: ReactNode;
  /** Right-aligned shortcut hint ("Ctrl+W"). */
  hint?: string;
  danger?: boolean;
  separator?: boolean;
}

export interface MeyMenuProps {
  items: MeyMenuItem[];
  onSelect: (id: string) => void;
  onClose?: () => void;
  /** Accessible name. Default "Menu". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyMenu — anchored action-menu panel (context menus, "…" menus).
 * Absolutely positioned: wrap in a `relative` parent and place with
 * className/style (defaults flush under the trigger's right edge via
 * the caller's `right-0 top-full` utilities). Keyboard: ↑↓ Enter Esc;
 * closes on outside click when onClose is given.
 */
export function MeyMenu({ items, onSelect, onClose, label = "Menu", className, style }: MeyMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const selectable = items.filter((i) => !i.separator);
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    if (!onClose) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [onClose]);

  const run = (id: string) => {
    onSelect(id);
    onClose?.();
  };

  let selectableIdx = -1;

  return (
    <div
      ref={rootRef}
      data-mey-menu
      role="menu"
      aria-label={label}
      tabIndex={-1}
      className={["mey-menu", className].filter(Boolean).join(" ")}
      style={style}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose?.();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setCursor((c) => Math.min(selectable.length - 1, c + 1));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setCursor((c) => Math.max(0, c - 1));
        } else if (e.key === "Enter") {
          const item = selectable[cursor];
          if (item) run(item.id);
        }
      }}
    >
      {items.map((item) =>
        item.separator ? (
          <div key={item.id} className="mey-menu__sep" role="separator" />
        ) : (
          (() => {
            selectableIdx += 1;
            const idx = selectableIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                data-mey-menu-item={item.id}
                data-active={idx === cursor || undefined}
                data-danger={item.danger || undefined}
                className="mey-menu__item"
                autoFocus={idx === 0}
                onMouseEnter={() => setCursor(idx)}
                onFocus={() => setCursor(idx)}
                onClick={() => run(item.id)}
              >
                {item.icon != null && (
                  <span className="mey-menu__icon" aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                <span className="mey-menu__label">{item.label}</span>
                {item.hint && <span className="mey-menu__hint">{item.hint}</span>}
              </button>
            );
          })()
        ),
      )}
    </div>
  );
}
