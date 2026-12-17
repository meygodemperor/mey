"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyIcon, MeySessionList, formatNumber } from "@meymatrix/ui";
import {
  deleteSession, listProjects, listSessions, loadOr, renameSession,
  type ProjectInfo, type SessionInfo,
} from "@/lib/opencode";

function projectLabel(p?: ProjectInfo) {
  if (!p) return "";
  return p.canonical.split("/").filter(Boolean).pop() ?? p.canonical;
}

export default function Home() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [live, setLive] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [s, p] = await Promise.all([
        loadOr(() => listSessions({ limit: 200 }), []),
        loadOr(() => listProjects(), []),
      ]);
      if (!alive) return;
      setSessions(s.data);
      setProjects(p.data);
      setLive(s.live && p.live);
    })();
    return () => { alive = false; };
  }, []);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const openSession = (s: SessionInfo) => {
    window.dispatchEvent(new CustomEvent("meyprompt:open-tab", { detail: { id: s.id, title: s.title || "New session" } }));
    router.push(`/session/${s.id}`);
  };

  const doRename = async (s: SessionInfo, title: string) => {
    const clean = title.trim();
    if (!clean || clean === s.title) return;
    setSessions((prev) => prev.map((x) => (x.id === s.id ? { ...x, title: clean } : x)));
    if (live) { try { await renameSession(s.id, clean); } catch { /* already updated locally */ } }
  };

  const doDelete = async (s: SessionInfo) => {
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
          <MeySessionList
            sessions={sessions
              .filter((s) => !projectId || s.projectID === projectId)
              .map((s) => ({
                id: s.id,
                title: s.title || "New session",
                projectLabel: projectLabel(projectById.get(s.projectID)),
                updated: s.time.updated,
              }))}
            newSessionHref="/session/new"
            emptyText="No sessions yet. Start a new session to begin."
            onOpen={(item) => { const s = sessions.find((x) => x.id === item.id); if (s) openSession(s); }}
            onRename={(item, title) => { const s = sessions.find((x) => x.id === item.id); if (s) void doRename(s, title); }}
            onDelete={(item) => { const s = sessions.find((x) => x.id === item.id); if (s) void doDelete(s); }}
          />

          {sessions.length > 0 && (
            <p className="oc-muted" style={{ fontSize: 12, padding: "0 10px" }}>
              {formatNumber(sessions.length)} {sessions.length === 1 ? "session" : "sessions"}{projectId ? ` in ${projectLabel(projectById.get(projectId))}` : ""}.
            </p>
          )}
        </section>
      </div>

      <style>{`.oc-home-project-select { display: none; } .oc-row-stack { display: flex; align-items: center; gap: 8px; min-width: 0; } @media (max-width: 760px) { .oc-home-grid { grid-template-columns: 1fr !important; padding: 16px 14px 40px !important; } .oc-home-side { display: none; } .oc-home-project-select { display: flex; align-items: center; gap: 8px; padding: 10px 12px; margin-bottom: 12px; color: var(--mey-text-muted); } .oc-row-stack { flex-direction: column; align-items: flex-start; gap: 1px; } }`}</style>
    </div>
  );
}
