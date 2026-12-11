"use client";

import { useMemo, useState, type HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyIcon } from "../icons/MeyIcon";
import "./chat.css";

export interface MeySessionListItem {
  id: string;
  title: string;
  projectLabel: string;
  updated: number;
}

export interface MeySessionListProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  sessions: MeySessionListItem[];
  /** Controlled search text (omit for internal state). */
  query?: string;
  onQueryChange?: (query: string) => void;
  searchPlaceholder?: string;
  onOpen?: (session: MeySessionListItem) => void;
  onRename?: (session: MeySessionListItem, title: string) => void;
  onDelete?: (session: MeySessionListItem) => void;
  /** When set, a "New session" link shows at the first group header. */
  newSessionHref?: string;
  emptyText?: string;
}

export interface MeySessionListImplProps extends MeySessionListProps {
  element: MeyElement;
}

function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
function groupLabel(ts: number) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = new Date(ts); day.setHours(0, 0, 0, 0);
  if (day.getTime() === today.getTime()) return "Today";
  if (day.getTime() === today.getTime() - 86_400_000) return "Yesterday";
  return day.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/**
 * MeySessionList — the grouped sessions home column: search pill,
 * Today/Yesterday/date groups (derived from timestamps), rows with
 * project chips and a rename/open/delete menu. Project filtering
 * stays with the app (pass pre-filtered sessions).
 */
export function MeySessionList(props: MeySessionListProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeySessionList");
  const Impl = resolveMeyComponent<MeySessionListImplProps>(element, "MeySessionList", MeySessionListImpl);
  return <Impl {...props} element={element} />;
}

function MeySessionListImpl({
  element, sessions, query: queryProp, onQueryChange, searchPlaceholder = "Search sessions",
  onOpen, onRename, onDelete, newSessionHref, emptyText, className, style, ...rest
}: MeySessionListImplProps) {
  const theme = useMeyElementTheme(element);
  const [innerQuery, setInnerQuery] = useState("");
  const query = queryProp ?? innerQuery;
  const setQuery = (v: string) => { if (queryProp === undefined) setInnerQuery(v); onQueryChange?.(v); };
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = q ? sessions.filter((s) => s.title.toLowerCase().includes(q) || s.projectLabel.toLowerCase().includes(q)) : sessions;
    const map = new Map<string, { label: string; rows: MeySessionListItem[] }>();
    for (const s of visible) {
      const key = dayKey(s.updated);
      const g = map.get(key) ?? { label: groupLabel(s.updated), rows: [] };
      g.rows.push(s);
      map.set(key, g);
    }
    return [...map.values()];
  }, [sessions, query]);

  return (
    <div
      {...rest}
      className={["mey-session-list", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      <label className="mey-session-list__search">
        <MeyIcon name="search" size={14} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label="Search sessions"
        />
      </label>

      {groups.length === 0 && (
        <p className="mey-session-list__empty">
          {sessions.length === 0 ? (emptyText ?? "No sessions yet.") : "No sessions match your search."}
        </p>
      )}

      {groups.map((g, gi) => (
        <div key={g.label} className="mey-session-list__group">
          <div className="mey-session-list__group-head">
            <span className="mey-session-list__group-label">{g.label}</span>
            {gi === 0 && newSessionHref && (
              <a href={newSessionHref} className="mey-session-list__new">
                <MeyIcon name="plus" size={13} /> New session
              </a>
            )}
          </div>
          <div className="mey-session-list__rows">
            {g.rows.map((s) => (
              <div key={s.id} className="mey-session-list__row-wrap">
                {renaming === s.id ? (
                  <form
                    className="mey-session-list__rename"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const title = draftTitle.trim();
                      setRenaming(null);
                      if (title && title !== s.title) onRename?.(s, title);
                    }}
                  >
                    <input autoFocus value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} aria-label="Session title" />
                    <button type="submit">Save</button>
                    <button type="button" onClick={() => setRenaming(null)}>Cancel</button>
                  </form>
                ) : (
                  <div
                    className="mey-session-list__row"
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpen?.(s)}
                    onKeyDown={(e) => { if (e.key === "Enter") onOpen?.(s); }}
                  >
                    <span className="mey-session-list__chip" aria-hidden="true">
                      {(s.projectLabel || "?").trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="mey-session-list__stack">
                      <span className="mey-session-list__title">{s.title || "New session"}</span>
                      {s.projectLabel && <span className="mey-session-list__project">{s.projectLabel}</span>}
                    </span>
                    {(onRename || onDelete) && (
                      <button
                        type="button"
                        aria-label={`More options for ${s.title}`}
                        className="mey-session-list__menu-btn"
                        onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === s.id ? null : s.id); }}
                      >
                        <MeyIcon name="ellipsis" size={14} />
                      </button>
                    )}
                  </div>
                )}
                {openMenu === s.id && (
                  <div className="mey-session-list__menu" role="menu">
                    {onRename && (
                      <button type="button" role="menuitem" onClick={() => { setOpenMenu(null); setRenaming(s.id); setDraftTitle(s.title); }}>Rename</button>
                    )}
                    <button type="button" role="menuitem" onClick={() => { setOpenMenu(null); onOpen?.(s); }}>Open</button>
                    {onDelete && (
                      <button type="button" role="menuitem" className="is-danger" onClick={() => { setOpenMenu(null); onDelete(s); }}>Delete session</button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
