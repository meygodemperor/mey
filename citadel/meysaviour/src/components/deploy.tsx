"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import { postJson } from "./post";
import type { Availability, Donation, Incident, Team } from "@/lib/board-types";
import { formatRand } from "@/lib/format";

const selectStyle = {
  borderColor: "var(--mey-line-strong)",
  background: "var(--mey-surface)",
  color: "var(--mey-text)",
  borderRadius: "0.375rem",
} as React.CSSProperties;
const selectCls = "h-10 w-full border px-3 text-sm outline-none";

function useBusy() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  async function run(url: string, body: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    setError(null);
    setDone(null);
    const res = await postJson(url, body);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    setDone(okMsg);
    router.refresh();
    return true;
  }
  return { busy, error, done, run, setDone };
}

export function AvailabilitySelect({ team, canEdit }: { team: Team; canEdit: boolean }) {
  const { busy, error, run } = useBusy();
  if (!canEdit) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <select
        aria-label={`Availability for ${team.name}`}
        className="h-9 border px-2 text-sm outline-none"
        style={selectStyle}
        defaultValue={team.availability}
        disabled={busy}
        onChange={(e) => void run("/api/teams", { action: "availability", id: team.id, availability: e.target.value as Availability }, "Availability saved.")}
      >
        <option value="available">available</option>
        <option value="deployed">deployed</option>
        <option value="standby">standby</option>
        <option value="rest">rest</option>
      </select>
      {error ? <span className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</span> : null}
    </span>
  );
}

export function TeamCreateForm() {
  const { busy, error, done, run } = useBusy();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await run("/api/teams", {
      name: String(fd.get("name") ?? ""),
      base_area: String(fd.get("base_area") ?? ""),
      skills: String(fd.get("skills") ?? ""),
      capacity_people: Number(fd.get("capacity_people") ?? 0),
      lead_name: String(fd.get("lead_name") ?? ""),
      notes: String(fd.get("notes") ?? ""),
    }, "Team registered and available for assignment.");
    if (ok) e.currentTarget.reset();
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2"><MeyLabel htmlFor="t-name">Team name</MeyLabel><MeyInput id="t-name" name="name" required minLength={3} placeholder="e.g. Water Rescue Two" /></div>
        <div className="grid gap-2"><MeyLabel htmlFor="t-base">Base area</MeyLabel><MeyInput id="t-base" name="base_area" placeholder="Town, province" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2"><MeyLabel htmlFor="t-skills">Skills (comma-separated)</MeyLabel><MeyInput id="t-skills" name="skills" placeholder="swift-water, rope access" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2"><MeyLabel htmlFor="t-cap">Capacity (people)</MeyLabel><MeyInput id="t-cap" name="capacity_people" type="number" min={0} placeholder="0" /></div>
          <div className="grid gap-2"><MeyLabel htmlFor="t-lead">Lead</MeyLabel><MeyInput id="t-lead" name="lead_name" placeholder="Name" /></div>
        </div>
      </div>
      <div className="grid gap-2"><MeyLabel htmlFor="t-notes">Notes</MeyLabel><MeyTextarea id="t-notes" name="notes" rows={2} /></div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Registering…" : "Register team"}</MeyButton></div>
    </form>
  );
}

export function AssignForm({ teams, incidents }: { teams: Team[]; incidents: Incident[] }) {
  const { busy, error, done, run } = useBusy();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await run("/api/deployments", {
      team_id: String(fd.get("team_id") ?? ""),
      incident_id: String(fd.get("incident_id") ?? ""),
      role_label: String(fd.get("role_label") ?? ""),
    }, "Team assigned — en route status recorded.");
    if (ok) e.currentTarget.reset();
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <MeyLabel htmlFor="a-team">Team</MeyLabel>
          <select id="a-team" name="team_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose a team</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.availability})</option>)}
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="a-inc">Incident</MeyLabel>
          <select id="a-inc" name="incident_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose an incident</option>
            {incidents.map((i) => <option key={i.id} value={i.id}>{i.code} — {i.title}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-2"><MeyLabel htmlFor="a-role">Role on incident</MeyLabel><MeyInput id="a-role" name="role_label" placeholder="e.g. Evacuation transport" /></div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Assigning…" : "Assign team"}</MeyButton></div>
    </form>
  );
}

export function DeploymentStatusButton({ id, to, label }: { id: string; to: string; label: string }) {
  const { busy, error, run } = useBusy();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <MeyButton size="sm" variant="secondary" disabled={busy} onClick={() => void run("/api/deployments", { action: "status", id, status: to }, "Deployment updated.")}>
        {busy ? "Saving…" : label}
      </MeyButton>
      {error ? <span className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</span> : null}
    </span>
  );
}

export function DonationForm() {
  const { busy, error, done, run } = useBusy();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await run("/api/donations", {
      donor_label: String(fd.get("donor_label") ?? ""),
      amount_rand: String(fd.get("amount_rand") ?? ""),
      method: String(fd.get("method") ?? "bank_receipt"),
      note: String(fd.get("note") ?? ""),
    }, "Donation recorded on the public ledger.");
    if (ok) e.currentTarget.reset();
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <MeyLabel htmlFor="d-donor">Donor alias (public)</MeyLabel>
          <MeyInput id="d-donor" name="donor_label" required maxLength={60} placeholder="e.g. Anonymous logistics donor" />
          <p className="m-0 text-xs opacity-70">
            Alias or organisation label only (max 60 characters) — never a person&apos;s full name,
            email or phone number. The ledger is public and append-only.
          </p>
        </div>
        <div className="grid gap-2"><MeyLabel htmlFor="d-amount">Amount (rand)</MeyLabel><MeyInput id="d-amount" name="amount_rand" required inputMode="decimal" placeholder="10000.00" /></div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="d-method">Method</MeyLabel>
          <select id="d-method" name="method" className={selectCls} style={selectStyle} defaultValue="bank_receipt">
            <option value="bank_receipt">Bank receipt</option><option value="card">Card</option><option value="cash">Cash</option><option value="in_kind">In-kind (valued)</option>
          </select>
        </div>
      </div>
      <div className="grid gap-2"><MeyLabel htmlFor="d-note">Note</MeyLabel><MeyInput id="d-note" name="note" placeholder="Appeal or reference" /></div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Record donation"}</MeyButton></div>
    </form>
  );
}

export function FundingForm({ deployments, donations }: { deployments: { id: string; label: string }[]; donations: Donation[] }) {
  const { busy, error, done, run } = useBusy();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await run("/api/funding", {
      deployment_id: String(fd.get("deployment_id") ?? ""),
      donation_id: String(fd.get("donation_id") ?? ""),
      amount_rand: String(fd.get("amount_rand") ?? ""),
    }, "Allocation recorded — the trace now links this donation to the deployment.");
    if (ok) e.currentTarget.reset();
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <MeyLabel htmlFor="f-dep">Deployment</MeyLabel>
          <select id="f-dep" name="deployment_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose deployment</option>
            {deployments.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="f-don">Donation</MeyLabel>
          <select id="f-don" name="donation_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose donation</option>
            {donations.map((d) => <option key={d.id} value={d.id}>{d.reference} — {formatRand(d.amount_cents)} ({d.donor_label})</option>)}
          </select>
        </div>
        <div className="grid gap-2"><MeyLabel htmlFor="f-amt">Allocate (rand)</MeyLabel><MeyInput id="f-amt" name="amount_rand" required inputMode="decimal" placeholder="0.00" /></div>
      </div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Allocating…" : "Allocate funding"}</MeyButton></div>
    </form>
  );
}

export function SpendForm({ deployments }: { deployments: { id: string; label: string }[] }) {
  const { busy, error, done, run } = useBusy();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await run("/api/expenditures", {
      deployment_id: String(fd.get("deployment_id") ?? ""),
      amount_rand: String(fd.get("amount_rand") ?? ""),
      category: String(fd.get("category") ?? "other"),
      description: String(fd.get("description") ?? ""),
      receipt_ref: String(fd.get("receipt_ref") ?? ""),
    }, "Spend recorded against the deployment's funding.");
    if (ok) e.currentTarget.reset();
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <MeyLabel htmlFor="s-dep">Deployment</MeyLabel>
          <select id="s-dep" name="deployment_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose deployment</option>
            {deployments.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2"><MeyLabel htmlFor="s-amt">Spend (rand)</MeyLabel><MeyInput id="s-amt" name="amount_rand" required inputMode="decimal" placeholder="0.00" /></div>
          <div className="grid gap-2">
            <MeyLabel htmlFor="s-cat">Category</MeyLabel>
            <select id="s-cat" name="category" className={selectCls} style={selectStyle} defaultValue="food">
              <option value="fuel">Fuel</option><option value="food">Food</option><option value="medical">Medical</option>
              <option value="shelter">Shelter</option><option value="transport">Transport</option><option value="equipment">Equipment</option>
              <option value="fees">Fees</option><option value="other">Other</option>
            </select>
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
        <div className="grid gap-2"><MeyLabel htmlFor="s-desc">Description</MeyLabel><MeyInput id="s-desc" name="description" placeholder="What was bought, for whom" /></div>
        <div className="grid gap-2"><MeyLabel htmlFor="s-rcpt">Receipt ref</MeyLabel><MeyInput id="s-rcpt" name="receipt_ref" placeholder="RCT-…" /></div>
      </div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Record spend"}</MeyButton></div>
    </form>
  );
}
