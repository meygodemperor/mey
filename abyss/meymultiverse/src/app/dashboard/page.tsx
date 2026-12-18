"use client";

/**
 * Dashboard — the workspace landing. A new account's first job is naming
 * its world; after that this plate switches workspaces, renames them,
 * sets the one points pool every hero buys from, and deletes them
 * (owner only). Chart density derives from the active canon.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { signOut } from "@meymatrix/auth/client";
import { meyDbDelete, meyDbPut, resetMeyStoreCache } from "@meymatrix/pwa/sync";
import { useWorkspace } from "@/lib/workspace";
import { useBible } from "@/lib/use-bible";
import { kickFlush, workspacesStore } from "@/lib/stores";
import { NumberField, TextField } from "@/components/Fields";
import ChartStage from "@/components/ChartStage";
import { PlateLabel, SeatHeader, StatColumns } from "@/components/Plate";

export default function DashboardPage() {
  const router = useRouter();
  const ws = useWorkspace();
  const bible = useBible();
  const [name, setName] = useState("");
  const [pool, setPool] = useState(100);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rename, setRename] = useState("");
  const [newPool, setNewPool] = useState(100);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (ws.active) {
      setRename(ws.active.name);
      setNewPool(ws.active.points_pool);
    }
  }, [ws.active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function createWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim(), pointsPool: pool }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not name the workspace.");
      const created = data.workspace as Record<string, unknown> & { id: string };
      // Server-created row: direct mirror put (no outbox op — the
      // upsert route deliberately does not write workspaces).
      await meyDbPut("workspaces", created as Record<string, unknown>);
      ws.setActive(created.id);
      kickFlush();
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not name the workspace.");
    } finally {
      setBusy(false);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!ws.active) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/workspaces", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId: ws.active.id, name: rename.trim(), pointsPool: newPool }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not save settings.");
      kickFlush();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteWorkspace() {
    if (!ws.active) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/workspaces?workspaceId=${encodeURIComponent(ws.active.id)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not delete the workspace.");
      }
      await meyDbDelete("workspaces", ws.active.id);
      ws.setActive("");
      setConfirmDelete(false);
      kickFlush();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the workspace.");
    } finally {
      setBusy(false);
    }
  }

  async function doSignOut() {
    resetMeyStoreCache();
    try {
      window.localStorage.removeItem("meymultiverse:active-workspace");
    } catch {
      /* ignore */
    }
    await signOut();
    router.push("/login");
    router.refresh();
  }

  const counts = {
    entries: bible.entries.length,
    events: bible.events.length,
    heroes: bible.characters.length,
    places: bible.places.length,
  };

  return (
    <div className="mm-page">
      <SeatHeader eyebrow={ws.email ? `Signed in as ${ws.email}` : "Dashboard"} title="The chart desk">
        {ws.active
          ? <>Active workspace: <strong className="mm-name">{ws.active.name}</strong>. Pick a seat below — the wheel is always there.</>
          : <>Name your world first. Everything after that is yours.</>}
      </SeatHeader>

      {ws.active?.is_starter ? (
        <div className="mm-plate">
          <PlateLabel folio="Plate · Starter">The demo seat&rsquo;s starter chart</PlateLabel>
          <p style={{ margin: 0 }}>
            This workspace arrives populated — a power menu, a calendar, four heroes and a starter
            issue — so every seat renders alive. It belongs to the demo Keeper seat: rename it,
            empty it, or delete it below. Your own workspaces start blank.
          </p>
        </div>
      ) : null}

      <MeyCard>
        <PlateLabel folio="Plate I">Your workspaces</PlateLabel>
        {!ws.ready ? (
          <p className="mm-muted">Loading your charts…</p>
        ) : ws.workspaces.length === 0 ? (
          <p className="mm-muted" style={{ marginTop: 0 }}>No workspace yet — the form below names your first world.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: ".45rem" }}>
            {ws.workspaces.map((w) => (
              <li key={w.id} className="mm-rowline">
                <button
                  type="button"
                  className={w.id === ws.activeId ? "mm-name" : undefined}
                  style={{ fontWeight: w.id === ws.activeId ? 700 : 400, background: "none", border: 0, padding: 0, cursor: "pointer", color: "var(--mey-text)", fontSize: "1.05rem" }}
                  onClick={() => ws.setActive(w.id)}
                >
                  {w.name}{w.id === ws.activeId ? " — active" : ""}
                </button>
                <span className="mm-nums mm-muted">{w.points_pool} PTS POOL{w.is_starter ? " · STARTER" : ""}</span>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={createWorkspace} className="mm-form-grid cols-2" style={{ marginTop: "1.1rem" }}>
          <TextField id="ws-name" label="Name your workspace" value={name} onChange={setName} placeholder="e.g. The Saltmarsh Chart" />
          <NumberField id="ws-pool" label="Points pool (per hero)" value={pool} onChange={setPool} />
          <div className="mm-actions">
            <MeyButton type="submit" disabled={busy || !name.trim()}>{busy ? "Naming…" : "Name my world"}</MeyButton>
          </div>
        </form>
        {error ? <p role="alert" style={{ marginBottom: 0 }}>{error}</p> : null}
      </MeyCard>

      {ws.active ? (
        <>
          <div className="mm-plate mm-ruled">
            <ChartStage counts={counts} plate={`Chart Nº — ${ws.active.name}`} />
            <StatColumns stats={[
              ["Entries", String(counts.entries)],
              ["Heroes", String(counts.heroes)],
              ["Events", String(counts.events)],
              ["Pool", `${ws.active.points_pool} PTS`],
            ]} />
          </div>

          {ws.isOwner ? (
            <MeyCard>
              <PlateLabel folio="Plate II">Workspace settings</PlateLabel>
              <form onSubmit={saveSettings} className="mm-form-grid cols-2">
                <TextField id="ws-rename" label="Workspace name" value={rename} onChange={setRename} />
                <NumberField id="ws-newpool" label="Points pool (per hero)" value={newPool} onChange={setNewPool} />
                <div className="mm-actions">
                  <MeyButton type="submit" variant="outline" disabled={busy}>Save settings</MeyButton>
                </div>
              </form>
              <div style={{ marginTop: "1.2rem" }}>
                {!confirmDelete ? (
                  <MeyButton variant="outline" disabled={busy} onClick={() => setConfirmDelete(true)}>Delete this workspace…</MeyButton>
                ) : (
                  <div className="mm-actions">
                    <span>Delete “{ws.active.name}” and everything in it?</span>
                    <MeyButton variant="outline" disabled={busy} onClick={() => void deleteWorkspace()}>Yes, delete it</MeyButton>
                    <MeyButton variant="ghost" disabled={busy} onClick={() => setConfirmDelete(false)}>Keep it</MeyButton>
                  </div>
                )}
              </div>
            </MeyCard>
          ) : null}
        </>
      ) : null}

      <div className="mm-actions">
        <MeyButton variant="outline" href="/hero">Open the Hero seat</MeyButton>
        <MeyButton variant="ghost" onClick={() => void doSignOut()}>Sign out</MeyButton>
      </div>
    </div>
  );
}
