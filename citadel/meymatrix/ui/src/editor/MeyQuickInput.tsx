"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./mey-quick-input.css";

/** One palette entry (file, command, symbol…). */
export interface MeyQuickItem {
  id: string;
  label: string;
  /** Right-aligned muted detail (path, shortcut hint). */
  hint?: string;
  /** Leading icon node (16px box). */
  icon?: ReactNode;
  /** Section header rendered above the first item of each group. */
  section?: string;
  /** Extra searchable text beyond the label. */
  keywords?: string;
}

export interface MeyQuickInputProps {
  items: MeyQuickItem[];
  placeholder?: string;
  /** Mode prefix glyph shown before the input (VS Code: ">"). */
  prefix?: string;
  initialQuery?: string;
  onSelect: (id: string) => void;
  onClose?: () => void;
  /** Accessible name. Default "Quick Input". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyQuickInput — the command-palette panel: filterable list with
 * keyboard cursor, sections, and starts-with ranking. The app owns
 * positioning/backdrop (render inside a fixed overlay). Filtering is
 * substring over label+hint+keywords; ">"-style mode prefixes are the
 * caller's query handling (strip before matching if desired).
 */
export function MeyQuickInput({
  items,
  placeholder = "Type a command or search…",
  prefix = ">",
  initialQuery = "",
  onSelect,
  onClose,
  label = "Quick Input",
  className,
  style,
}: MeyQuickInputProps) {
  const [query, setQuery] = useState(initialQuery);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const scored = items
      .map((item) => {
        const hay = `${item.label} ${item.hint ?? ""} ${item.keywords ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return null;
        return { item, rank: item.label.toLowerCase().startsWith(q) ? 0 : 1 };
      })
      .filter((x): x is { item: MeyQuickItem; rank: number } => x !== null);
    scored.sort((a, b) => a.rank - b.rank);
    return scored.map((x) => x.item);
  }, [items, query]);

  const run = (item: MeyQuickItem) => {
    onSelect(item.id);
    onClose?.();
  };

  let lastSection: string | undefined;

  return (
    <div
      data-mey-quickinput
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className={["mey-quickinput", className].filter(Boolean).join(" ")}
      style={style}
    >
      <div className="mey-quickinput__row">
        {prefix && (
          <span className="mey-quickinput__prefix" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              onClose?.();
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor((c) => Math.min(filtered.length - 1, c + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((c) => Math.max(0, c - 1));
            } else if (e.key === "Enter") {
              const item = filtered[cursor];
              if (item) run(item);
            }
          }}
          placeholder={placeholder}
          aria-label={label}
          className="mey-quickinput__input"
        />
      </div>
      <ul role="listbox" className="mey-quickinput__list">
        {filtered.map((item, i) => {
          const header = item.section && item.section !== lastSection ? item.section : null;
          lastSection = item.section;
          return (
            <li key={item.id}>
              {header && (
                <div className="mey-quickinput__section" aria-hidden="true">
                  {header}
                </div>
              )}
              <button
                type="button"
                role="option"
                aria-selected={i === cursor}
                data-mey-quickinput-item={item.id}
                data-active={i === cursor || undefined}
                className="mey-quickinput__item"
                onMouseEnter={() => setCursor(i)}
                onClick={() => run(item)}
              >
                {item.icon != null && (
                  <span className="mey-quickinput__icon" aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                <span className="mey-quickinput__label">{item.label}</span>
                {item.hint && <span className="mey-quickinput__hint">{item.hint}</span>}
              </button>
            </li>
          );
        })}
        {filtered.length === 0 && <li className="mey-quickinput__empty">No matching items.</li>}
      </ul>
    </div>
  );
}
