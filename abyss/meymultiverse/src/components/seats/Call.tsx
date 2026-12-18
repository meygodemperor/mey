"use client";

/**
 * Call seat — who is in the workspace, invites, and the activity feed.
 * Conflict posture is stated plainly: last synced edit wins per row.
 */
import { useCallback, useEffect, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import { useBible } from "@/lib/use-bible";
import { SelectField, TextField } from "@/components/Fields";
import { EmptyPlate, PlateLabel, SeatHeader } from "@/components/Plate";
import type { ActivityRow, MemberRole, MembershipRow } from "@/lib/board-types";

function Gate({ ready, hasWs, children }: { ready: boolean; hasWs: boolean; children: React.ReactNode }) {
  if (!ready) return <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>;
  if (!hasWs) {
    return (
      <EmptyPlate title="Name your workspace first">
        <a className="mm-link" href="/dashboard">Go to the chart desk</a> — memberships belong to a workspace.
      </EmptyPlate>
    );
  }
  return <>{children}</>;
}

export function CallMembersPage() {
  const bible = useBible();
  const [members, setMembers] = useState<MembershipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("editor");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!bible.workspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/memberships?workspaceId=${encodeURIComponent(bible.workspaceId)}`, { credentials: "same-origin" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not load members.");
      setMembers(data.members ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load members.");
    } finally {
      setLoading(false);
    }
  }, [bible.workspaceId]);

  useEffect(() => { void load(); }, [load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setNotice(null);
    const res = await fetch("/api/memberships", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId: bible.workspaceId, email: email.trim(), role: inviteRole }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Could not invite."); return; }
    setNotice(`Invited ${email.trim()} as ${inviteRole} — their seat wakes when they sign in with that email.`);
    setEmail("");
    void load();
  }

  async function setRole(memberId: string, next: MemberRole) {
    setError(null); setNotice(null);
    const res = await fetch("/api/memberships", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId: bible.workspaceId, membershipId: memberId, role: next }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Could not change the role."); return; }
    setNotice("Role changed.");
    void load();
  }

  async function remove(memberId: string) {
    setError(null); setNotice(null);
    const res = await fetch(`/api/memberships?workspaceId=${encodeURIComponent(bible.workspaceId ?? "")}&membershipId=${encodeURIComponent(memberId)}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Could not remove the member."); return; }
    setNotice("Member removed.");
    void load();
  }

  const canInvite = bible.role === "owner" || bible.role === "editor";

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Air · Call — Members" title="Who is in">
        Owners edit everything. Editors create. Viewers read and export. Nobody outside the
        workspace sees any of it.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate">
          <PlateLabel folio="Roll">Membership roll</PlateLabel>
          {loading ? (
            <p className="mm-muted" style={{ marginBottom: 0 }}>Reading the roll…</p>
          ) : members.length ? (
            <div style={{ display: "grid", gap: ".7rem" }}>
              {members.map((m) => (
                <div key={m.id} className="mm-rowline" style={{ justifyContent: "space-between", borderBottom: "1px solid var(--mey-line)", paddingBottom: ".55rem" }}>
                  <span>
                    <strong>{m.email}</strong>{" "}
                    <span className="mm-nums mm-muted">
                      {m.role.toUpperCase()}{m.accepted ? "" : " · INVITED — NOT YET IN"}
                    </span>
                  </span>
                  {bible.isOwner ? (
                    <span className="mm-actions">
                      <select
                        aria-label={`Role for ${m.email}`}
                        className="mm-select"
                        style={{ width: "auto", minHeight: "2rem" }}
                        value={m.role}
                        onChange={(e) => void setRole(m.id, e.target.value as MemberRole)}
                      >
                        <option value="owner">owner</option>
                        <option value="editor">editor</option>
                        <option value="viewer">viewer</option>
                      </select>
                      <MeyButton type="button" size="sm" variant="ghost" onClick={() => void remove(m.id)}>Remove</MeyButton>
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>You are the only name on the roll so far.</p>
          )}
          {error ? <p role="alert">{error}</p> : null}
          {notice ? <p className="mm-muted">{notice}</p> : null}
        </div>

        {canInvite ? (
          <form onSubmit={invite} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
            <PlateLabel folio="Invite">Invite by email</PlateLabel>
            <div className="mm-form-grid cols-2">
              <TextField id="invite-email" label="Email" type="email" value={email} onChange={setEmail} placeholder="collaborator@example.com" />
              <SelectField id="invite-role" label="Role" value={inviteRole} onChange={(v) => setInviteRole(v as MemberRole)}>
                <option value="editor">Editor — creates and edits</option>
                <option value="viewer">Viewer — reads and exports</option>
                <option value="owner">Owner — everything, incl. invites</option>
              </SelectField>
            </div>
            <div className="mm-actions"><MeyButton type="submit" disabled={!email.trim()}>Send invite</MeyButton></div>
            <p className="mm-muted" style={{ margin: 0 }}>
              The invite is a seat held open: when that email signs in, the workspace membership
              accepts automatically and the canon converges on their device.
            </p>
          </form>
        ) : (
          <p className="mm-muted">Viewers cannot invite. Ask an editor or the owner.</p>
        )}
      </Gate>
    </div>
  );
}

export function CallActivityPage() {
  const bible = useBible();
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bible.workspaceId) { setLoading(false); return; }
    let live = true;
    void fetch(`/api/activity?workspaceId=${encodeURIComponent(bible.workspaceId)}`, { credentials: "same-origin" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!live) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load activity.");
        setRows(data.activity ?? []);
      })
      .catch((err) => { if (live) setError(err instanceof Error ? err.message : "Could not load activity."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [bible.workspaceId]);

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Air · Call — Activity" title="What changed lately">
        Written by the routes as work lands — not by hand, so the feed stays honest.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate mm-ruled">
          <PlateLabel folio="Posture">How edits settle</PlateLabel>
          <p style={{ margin: 0 }}>
            Last synced edit wins, per row. Offline edits queue on this device and converge when
            you reconnect — there is no field-by-field merge. Two people editing the same entry
            will see whichever version synced last.
          </p>
        </div>
        <div className="mm-plate">
          <PlateLabel folio="Feed">Latest changes</PlateLabel>
          {loading ? (
            <p className="mm-muted" style={{ marginBottom: 0 }}>Reading the feed…</p>
          ) : error ? (
            <p role="alert" style={{ marginBottom: 0 }}>{error}</p>
          ) : rows.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".45rem" }}>
              {rows.map((r) => (
                <li key={r.id}>
                  <span className="mm-nums mm-muted">{new Date(r.created_at).toLocaleString("en-ZA", { hour12: false })}</span>{" "}
                  — <strong>{r.actor_email || "someone"}</strong> {r.verb}{r.entity ? <>: <span className="mm-name">{r.entity}</span></> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>Nothing has been logged yet. Your first save writes the first line here.</p>
          )}
        </div>
      </Gate>
    </div>
  );
}
