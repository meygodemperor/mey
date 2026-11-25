"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./mey-tree-view.css";

export interface MeyTreeViewItem {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Child items — the tree nests. */
  children?: MeyTreeViewItem[];
}

export interface MeyTreeViewProps {
  /** Element brand — voices the rows. Falls back to MeyProvider. */
  element?: string;
  items: MeyTreeViewItem[];
  value?: string | null;
  defaultValue?: string | null;
  onSelect?: (id: string) => void;
  defaultExpanded?: string[];
  /** Selecting a row expands it. Default true. */
  expandOnSelect?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyTreeViewImplProps extends MeyTreeViewProps {
  element: string;
}

/**
 * MeyTreeView — the vault tree (files/trees/folders).
 *
 * The Obsidian sidebar of the tree forge: nested rows, chevrons, single
 * selection, keyboard arrows. Visually distinct from `MeyOutline` (which
 * serves editor rails) — this one is the tree-tool's own list, with a
 * leading marker per row.
 */
export function MeyTreeView(props: MeyTreeViewProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyTreeView");
  const Impl = resolveMeyComponent<MeyTreeViewImplProps>(element, "MeyTreeView", MeyTreeViewImpl);
  return <Impl {...props} element={element} />;
}

function hasKids(items: MeyTreeViewItem[], id: string): boolean {
  for (const item of items) {
    if (item.id === id && item.children?.length) return true;
    if (item.children && hasKids(item.children, id)) return true;
  }
  return false;
}

function collectIds(items: MeyTreeViewItem[], out: string[] = []): string[] {
  for (const item of items) {
    out.push(item.id);
    if (item.children) collectIds(item.children, out);
  }
  return out;
}

export function MeyTreeViewImpl({
  element,
  items,
  value,
  defaultValue = null,
  onSelect,
  defaultExpanded = [],
  expandOnSelect = true,
  label = "Trees",
  className,
  style,
}: MeyTreeViewImplProps) {
  const theme = useMeyElementTheme(element);
  const [inner, setInner] = useState<string | null>(defaultValue);
  const selected = value ?? inner;
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpanded));

  const select = (id: string) => {
    if (value === undefined) setInner(id);
    onSelect?.(id);
    if (expandOnSelect && hasKids(items, id)) setExpanded((prev) => new Set(prev).add(id));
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
    if (e.key === "ArrowDown" && idx < all.length - 1) {
      e.preventDefault();
      select(all[idx + 1]);
      document.querySelector<HTMLButtonElement>(`[data-tree-row="${all[idx + 1]}"]`)?.focus();
    } else if (e.key === "ArrowUp" && idx > 0) {
      e.preventDefault();
      select(all[idx - 1]);
      document.querySelector<HTMLButtonElement>(`[data-tree-row="${all[idx - 1]}"]`)?.focus();
    } else if (e.key === "ArrowRight" && hasKids(items, id) && !expanded.has(id)) {
      e.preventDefault();
      toggleExpand(id);
    } else if (e.key === "ArrowLeft" && expanded.has(id)) {
      e.preventDefault();
      toggleExpand(id);
    }
  };

  const renderRows = (rows: MeyTreeViewItem[], depth: number) =>
    rows.map((item) => {
      const isOpen = expanded.has(item.id);
      const isSelected = selected === item.id;
      const kids = !!item.children?.length;
      return (
        <li key={item.id} className="mey-tree-view__li">
          <div className="mey-tree-view__row" data-selected={isSelected || undefined} style={{ "--tree-depth": depth } as CSSProperties}>
            <button
              type="button"
              data-tree-row={item.id}
              className={cn("mey-tree-view__item", isSelected && "mey-tree-view__item--selected")}
              aria-current={isSelected ? "true" : undefined}
              onClick={() => select(item.id)}
              onKeyDown={(e) => onRowKeyDown(e, item.id)}
            >
              {kids ? (
                <span
                  className="mey-tree-view__chevron"
                  aria-hidden="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(item.id);
                  }}
                >
                  {isOpen ? "▾" : "▸"}
                </span>
              ) : (
                <span className="mey-tree-view__chevron mey-tree-view__chevron--leaf" aria-hidden="true">
                  ◦
                </span>
              )}
              {item.icon != null && <span className="mey-tree-view__icon">{item.icon}</span>}
              <span className="mey-tree-view__label">{item.label}</span>
            </button>
          </div>
          {kids && isOpen && <ul className="mey-tree-view__list">{renderRows(item.children!, depth + 1)}</ul>}
        </li>
      );
    });

  return (
    <nav
      data-mey-tree-view
      data-element={element}
      aria-label={label}
      className={cn("mey-tree-view", className)}
      style={{ ...theme.vars, ...style }}
    >
      <ul className="mey-tree-view__list" role="tree">
        {renderRows(items, 0)}
      </ul>
    </nav>
  );
}
