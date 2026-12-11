"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyIcon } from "@meymatrix/ui";
import {
  deleteSession, listProjects, listSessions, loadOr, renameSession,
  type ProjectInfo, type SessionInfo,
} from "@/lib/opencode";
import { FIXTURE_PROJECTS, FIXTURE_SESSIONS } from "@/lib/fixtures";
import { formatNumber } from "@/lib/format";

function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
function groupLabel(ts: number) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const yesterday = today.getTime() - 86_400_000;
  const day = new Date(ts); day.setHours(0, 0, 0, 0);
  if (day.getTime() === today.getTime()) return "Today";
  if (day.getTime() === yesterday) return "Yesterday";
  return day.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function projectLabel(p?: ProjectInfo) {
  if (!p) return "";
  return p.canonical.split("/").filter(Boolean).pop() ?? p.canonical;
}

export default function Home() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionInfo[]>(FIXTURE_SESSIONS);
  const [projects, setProjects] = useState<ProjectInfo[]>(FIXTURE_PROJECTS);
  const [live, setLive] = useState(false);
  const [query, setQuery] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const [s, p] = await Promise.all([
        loadOr(() => listSessions({ limit: 300 }), FIXTURE_SESSIONS),
        loadOr(() => listProjects(), FIXTURE_PROJECTS),
      ]);
      if (!alive) return;
      setSessions(s.data);
      setProjects(p.data);
      setLive(s.live && p.live);
    })();
    return () => { alive = false; };
  }, []);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      if (projectId && s.projectID !== projectId) return false;
      if (!q) return true;
      const proj = projectById.get(s.projectID);
      return s.title.toLowerCase().includes(q) || (proj?.canonical.toLowerCase().includes(q) ?? false);
    });
  }, [sessions, query, projectId, projectById]);

  const groups = useMemo(() => {
    const map = new Map<string, { label: string; rows: SessionInfo[] }>();
    for (const s of visible) {
      const key = dayKey(s.time.updated);
      const g = map.get(key) ?? { label: groupLabel(s.time.updated), rows: [] };
      g.rows.push(s);
      map.set(key, g);
    }
    return [...map.values()];
  }, [visible]);

  const openSession = (s: SessionInfo) => {
    window.dispatchEvent(new CustomEvent("meyprompt:open-tab", { detail: { id: s.id, title: s.title || "New session" } }));
    router.push(`/session/${s.id}`);
  };

  const doRename = async (s: SessionInfo) => {
    const title = draftTitle.trim();
    setRenaming(null);
    if (!title || title === s.title) return;
    setSessions((prev) => prev.map((x) => (x.id === s.id ? { ...x, title } : x)));
    if (live) { try { await renameSession(s.id, title); } catch { /* fixture/demo already updated locally */ } }
  };

  const doDelete = async (s: SessionInfo) => {
    setOpenMenu(null);
    setSessions((prev) => prev.filter((x) => x.id !== s.id));
    if (live) { try { await deleteSession(s.id); } catch { /* already removed locally */ } }
  };

  return (
    <div className="oc-scroll">
      <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, 300px) minmax(0, 1fr)", gap: 24, maxWidth: 1080, margin: "0 auto", padding: "36px 32px 48px" }} className="oc-home-grid">
        <aside className="oc-home-side">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: 13, color: "var(--mey-text-muted)", fontWeight: 600 }}>Projects</span>
            <Link href="/settings?tab=server" className="oc-topbar__icon" title="Server settings" aria-label="Server settings">
              <MeyIcon name="folder" size={15} />
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {projects.map((p) => {
              const label = projectLabel(p);
              const active = projectId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className="oc-session-row"
                  data-active={active || undefined}
                  style={active ? { background: "color-mix(in srgb, var(--mey-text) 8%, transparent)" } : undefined}
                  onClick={() => setProjectId(active ? null : p.id)}
                >
                  <span className="oc-topbar__chip" aria-hidden="true">{label.charAt(0).toUpperCase()}</span>
                  <span className="oc-session-row__title" style={{ fontWeight: 500 }}>{label}</span>
                </button>
              );
            })}
            {projects.length === 0 && <p className="oc-muted" style={{ fontSize: 12.5, padding: "4px 10px" }}>No projects yet.</p>}
          </div>
          <nav style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 34 }} aria-label="Home">
            <Link href="/automations" className="oc-session-row" style={{ color: "var(--mey-text-muted)" }}>
              <MeyIcon name="clock" size={15} /><span style={{ fontWeight: 500 }}>Automations</span>
            </Link>
            <Link href="/settings" className="oc-session-row" style={{ color: "var(--mey-text-muted)" }}>
              <MeyIcon name="gear" size={15} /><span style={{ fontWeight: 500 }}>Settings</span>
            </Link>
            <Link href="/help" className="oc-session-row" style={{ color: "var(--mey-text-muted)" }}>
              <span aria-hidden="true" style={{ width: 15, textAlign: "center" }}>?</span><span style={{ fontWeight: 500 }}>Help</span>
            </Link>
          </nav>
        </aside>

        <section style={{ minWidth: 0 }}>
          <label className="oc-home-project-select">
            <MeyIcon name="folder" size={15} />
            <select
              aria-label="Project"
              value={projectId ?? ""}
              onChange={(e) => setProjectId(e.target.value || null)}
              style={{ flex: 1, background: "none", border: 0, outline: "none", color: "var(--mey-text)", font: "inherit", fontSize: 13.5 }}
            >
              <option value="">All projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectLabel(p)}</option>)}
            </select>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, background: "color-mix(in srgb, var(--mey-text) 7%, transparent)", borderRadius: 10, padding: "9px 12px", marginBottom: 22 }}>
            <MeyIcon name="search" size={14} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sessions"
              aria-label="Search sessions"
              style={{ flex: 1, background: "none", border: 0, outline: "none", color: "var(--mey-text)", font: "inherit", fontSize: 13.5 }}
            />
          </label>

          {!live && (
            <p className="oc-muted" style={{ fontSize: 12, marginBottom: 14 }}>
              Demo data — the OpenCode server did not answer. Open <Link href="/settings?tab=server" style={{ color: "var(--mey-accent)" }}>Settings · Server</Link> to point MeyPrompt at your server.
            </p>
          )}

          {groups.length === 0 && (
            <p className="oc-muted" style={{ fontSize: 13.5 }}>
              {sessions.length === 0 ? "No sessions yet. Start a new session to begin." : "No sessions match your search."}
            </p>
          )}

          {groups.map((g) => (
            <div key={g.label} style={{ marginBottom: 26 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, padding: "0 10px" }}>
                <span className="oc-muted" style={{ fontSize: 13, fontWeight: 600 }}>{g.label}</span>
                {g.label === groups[0].label && (
                  <Link href="/session/new" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--mey-text)", textDecoration: "none", fontSize: 13 }}>
                    <MeyIcon name="plus" size={13} /> New session
                  </Link>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {g.rows.map((s) => {
                  const proj = projectById.get(s.projectID);
                  const label = projectLabel(proj);
                  return (
                    <div key={s.id} style={{ position: "relative" }}>
                      {renaming === s.id ? (
                        <form
                          onSubmit={(e) => { e.preventDefault(); void doRename(s); }}
                          style={{ display: "flex", gap: 8, padding: "6px 10px" }}
                        >
                          <input
                            autoFocus
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            aria-label="Session title"
                            style={{ flex: 1, background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line-strong)", borderRadius: 8, padding: "6px 10px", color: "var(--mey-text)", font: "inherit" }}
                          />
                          <button type="submit" style={{ background: "none", border: 0, color: "var(--mey-accent)", cursor: "pointer", font: "inherit", fontWeight: 600 }}>Save</button>
                          <button type="button" onClick={() => setRenaming(null)} style={{ background: "none", border: 0, color: "var(--mey-text-muted)", cursor: "pointer", font: "inherit" }}>Cancel</button>
                        </form>
                      ) : (
                        <div className="oc-session-row" role="button" tabIndex={0} onClick={() => openSession(s)} onKeyDown={(e) => { if (e.key === "Enter") openSession(s); }}>
                          <span className="oc-topbar__chip" aria-hidden="true">{label.charAt(0).toUpperCase() || "M"}</span>
                          <span className="oc-row-stack" style={{ flex: 1, minWidth: 0 }}>
                            <span className="oc-session-row__title">{s.title || "New session"}</span>
                            {label && <span className="oc-session-row__project">{label}</span>}
                          </span>
                          <button
                            type="button"
                            aria-label={`More options for ${s.title}`}
                            className="oc-topbar__icon"
                            style={{ width: 24, height: 24 }}
                            onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === s.id ? null : s.id); }}
                          >
                            <MeyIcon name="ellipsis" size={14} />
                          </button>
                        </div>
                      )}
                      {openMenu === s.id && (
                        <div style={{ position: "absolute", right: 8, top: "100%", zIndex: 30, background: "var(--mey-overlay, var(--mey-surface))", border: "1px solid var(--mey-line-strong)", borderRadius: 10, padding: 4, minWidth: 160, boxShadow: "var(--mey-shadow)" }}>
                          <button type="button" className="oc-settings-nav-item" onClick={() => { setOpenMenu(null); setRenaming(s.id); setDraftTitle(s.title); }}>Rename</button>
                          <button type="button" className="oc-settings-nav-item" onClick={() => { setOpenMenu(null); openSession(s); }}>Open</button>
                          <button type="button" className="oc-settings-nav-item" style={{ color: "var(--mey-danger)" }} onClick={() => void doDelete(s)}>Delete session</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {sessions.length > 0 && (
            <p className="oc-muted" style={{ fontSize: 12, padding: "0 10px" }}>
              {formatNumber(sessions.length)} sessions{projectId ? ` in ${projectLabel(projectById.get(projectId))}` : ""}.
            </p>
          )}
        </section>
      </div>

      <style>{`.oc-home-project-select { display: none; } .oc-row-stack { display: flex; align-items: center; gap: 8px; min-width: 0; } @media (max-width: 760px) { .oc-home-grid { grid-template-columns: 1fr !important; padding: 16px 14px 40px !important; } .oc-home-side { display: none; } .oc-home-project-select { display: flex; align-items: center; gap: 8px; padding: 10px 12px; margin-bottom: 12px; color: var(--mey-text-muted); } .oc-row-stack { flex-direction: column; align-items: flex-start; gap: 1px; } }`}</style>
    </div>
  );
}
