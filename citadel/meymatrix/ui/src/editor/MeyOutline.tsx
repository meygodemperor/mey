"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyMode, themeVarsFor } from "../brand/MeyMode";
import "./mey-outline.css";

export interface MeyOutlineItem {
  id: string;
  label: string;
  /** Rendered before the label (glyph, dot, eye…). */
  icon?: ReactNode;
  /** Child items. */
  children?: MeyOutlineItem[];
}

export interface MeyOutlineProps {
  /** Element brand — voices the rail. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Rows, nested. */
  items: MeyOutlineItem[];
  /** Controlled selection id. */
  value?: string | null;
  /** Uncontrolled initial selection. */
  defaultValue?: string | null;
  onSelect?: (id: string) => void;
  /** Expand these ids on mount (controlled afterwards via expandOnSelect). */
  defaultExpanded?: string[];
  /** Selecting a row expands its children. Default true. */
  expandOnSelect?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyOutlineImplProps extends MeyOutlineProps {
  element: MeyElement;
}

/**
 * MeyOutline — the left-rail hierarchical list.
 *
 * The Obsidian sidebar: nested rows, chevron expand/collapse, keyboard
 * arrow navigation, single selection. Scrolls inside its pane, never the
 * page.
 */
export function MeyOutline(props: MeyOutlineProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyOutline");
  const Impl = resolveMeyComponent<MeyOutlineImplProps>(element, "MeyOutline", MeyOutlineImpl);
  return <Impl {...props} element={element} />;
}

function hasChild(items: MeyOutlineItem[], id: string): boolean {
  for (const item of items) {
    if (item.id === id && item.children?.length) return true;
    if (item.children && hasChild(item.children, id)) return true;
  }
  return false;
}

function collectIds(items: MeyOutlineItem[], out: string[] = []): string[] {
  for (const item of items) {
    out.push(item.id);
    if (item.children) collectIds(item.children, out);
  }
  return out;
}

export function MeyOutlineImpl({
  element,
  items,
  value,
  defaultValue = null,
  onSelect,
  defaultExpanded = [],
  expandOnSelect = true,
  label = "Outline",
  className,
  style,
}: MeyOutlineImplProps) {
  const { mode } = useMeyMode();
  const theme = themeVarsFor(element, mode);
  const [inner, setInner] = useState<string | null>(defaultValue);
  const selected = value ?? inner;
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpanded));
  const rootRef = useRef<HTMLElement | null>(null);

  const select = (id: string) => {
    if (value === undefined) setInner(id);
    onSelect?.(id);
    if (expandOnSelect && hasChild(items, id)) setExpanded((prev) => new Set(prev).add(id));
  };

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onRowKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, id: string) => {
    const all = collectIds(items);
    const idx = all.indexOf(id);
    const focusRow = (id: string) =>
      rootRef.current?.querySelector<HTMLButtonElement>(`[data-outline-row="${CSS.escape(id)}"]`)?.focus();
    if (e.key === "ArrowDown" && idx < all.length - 1) {
      e.preventDefault();
      select(all[idx + 1]);
      focusRow(all[idx + 1]);
    } else if (e.key === "ArrowUp" && idx > 0) {
      e.preventDefault();
      select(all[idx - 1]);
      focusRow(all[idx - 1]);
    } else if (e.key === "ArrowRight" && hasChild(items, id) && !expanded.has(id)) {
      e.preventDefault();
      toggleExpand(id);
    } else if (e.key === "ArrowLeft" && expanded.has(id)) {
      e.preventDefault();
      toggleExpand(id);
    }
  };

  const renderRows = (rows: MeyOutlineItem[], depth: number) =>
    rows.map((item) => {
      const isOpen = expanded.has(item.id);
      const isSelected = selected === item.id;
      const hasKids = !!item.children?.length;
      return (
        <li key={item.id} className="mey-outline__li">
          <div className="mey-outline__row" data-selected={isSelected || undefined} style={{ "--outline-depth": depth } as CSSProperties}>
            <button
              type="button"
              data-outline-row={item.id}
              className={cn("mey-outline__item", isSelected && "mey-outline__item--selected")}
              aria-current={isSelected ? "true" : undefined}
              onClick={() => select(item.id)}
              onKeyDown={(e) => onRowKeyDown(e, item.id)}
            >
              {hasKids ? (
                <span
                  className="mey-outline__chevron"
                  role="presentation"
                  aria-hidden="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(item.id);
                  }}
                >
                  {isOpen ? "▾" : "▸"}
                </span>
              ) : (
                <span className="mey-outline__chevron mey-outline__chevron--empty" aria-hidden="true" />
              )}
              {item.icon != null && <span className="mey-outline__icon">{item.icon}</span>}
              <span className="mey-outline__label">{item.label}</span>
            </button>
          </div>
          {hasKids && isOpen && <ul className="mey-outline__list">{renderRows(item.children!, depth + 1)}</ul>}
        </li>
      );
    });

  return (
    <nav
      ref={rootRef}
      data-mey-outline
      data-element={element}
      aria-label={label}
      className={cn("mey-outline", className)}
      style={{ ...theme, ...style }}
    >
      <ul className="mey-outline__list" role="tree">
        {renderRows(items, 0)}
      </ul>
    </nav>
  );
}
