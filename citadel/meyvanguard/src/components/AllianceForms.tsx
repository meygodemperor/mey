"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import type { AllianceData, WardLine } from "@/lib/board-types";

/**
 * AllianceForms — found-an-agency (threshold-free: immediate active
 * row, founder recorded), private-agency application to an alliance,
 * and opening a shared campaign.
 */
/** Found-an-Agency form (Agency seat) — threshold-free founding with
 *  free-text SA place; the founder is recorded and active immediately. */
export function FoundAgencyForm({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", purpose: "", province: "", city: "", suburb: "" });

  if (!signedIn) {
    return (
      <MeyCard className="p-5 text-left">
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=/agency" className="underline underline-offset-4">Take a seat</Link> to found your Agency — no threshold, no permission.
        </p>
      </MeyCard>
    );
  }
  return (
    <MeyCard className="p-5 text-left sm:p-6">
      <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>Found your Agency</p>
      <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
        A physical crew of heroes in a place, like a friends-of-the-park group for helping in any form. Active the moment you found it.
      </p>
      <form className="mt-3 grid gap-3" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setError(null); setNotice(null);
        try {
          const res = await fetch("/api/alliance", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "found", ...form }),
          });
          const json = (await res.json().catch(() => null)) as { error?: string } | null;
          if (!res.ok) throw new Error(json?.error ?? "The agency didn't take root.");
          setNotice("Founded — you're on the network. Your Agency is live.");
          setForm({ name: "", purpose: "", province: "", city: "", suburb: "" });
        } catch (err) {
          setError(err instanceof Error ? err.message : "The agency didn't take root.");
        } finally { setBusy(false); router.refresh(); }
      }}>
        <div className="grid gap-1.5">
          <MeyLabel htmlFor="fa-name">Agency name</MeyLabel>
          <MeyInput id="fa-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Khayelitsha Menders" required />
        </div>
        <div className="grid gap-1.5">
          <MeyLabel htmlFor="fa-place">Place — province · city · suburb</MeyLabel>
          <div className="grid grid-cols-3 gap-2">
            <MeyInput id="fa-province" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} placeholder="Western Cape" aria-label="Province" />
            <MeyInput id="fa-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Cape Town" aria-label="City" />
            <MeyInput id="fa-suburb" value={form.suburb} onChange={(e) => setForm({ ...form, suburb: e.target.value })} placeholder="Observatory" aria-label="Suburb" />
          </div>
        </div>
        <div className="grid gap-1.5">
          <MeyLabel htmlFor="fa-purpose">Purpose</MeyLabel>
          <MeyTextarea id="fa-purpose" rows={2} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="What this agency carries…" />
        </div>
        <div><MeyButton type="submit" size="sm" disabled={busy}>{busy ? "Founding…" : "Found it"}</MeyButton></div>
        {notice && <p className="text-sm font-medium" style={{ color: "var(--mey-accent2)" }} role="status">{notice}</p>}
        {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}
      </form>
    </MeyCard>
  );
}

export default function AllianceForms({ data, wards }: { data: AllianceData; wards: WardLine[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [found, setFound] = useState({ name: "", purpose: "", wardId: wards[0]?.id ?? "", province: "", city: "", suburb: "" });
  const [priv, setPriv] = useState({ name: "", purpose: "", allianceId: data.alliances[0]?.id ?? "" });
  const [camp, setCamp] = useState({ title: "", purpose: "", allianceId: "", agencyId: "" });

  async function post(action: string, payload: Record<string, unknown>, done: string) {
    setBusy(action);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/alliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? "That didn't take root.");
      setNotice(done);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't take root.");
      return false;
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  if (!data.signedIn) {
    return (
      <MeyCard className="p-5 text-left">
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=/alliance" className="underline underline-offset-4">Take a seat</Link> to found an agency or apply as a Private Agency.
        </p>
      </MeyCard>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-3" data-alliance-forms>
      <MeyCard className="p-5 text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>Found an Agency</p>
        <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>No threshold, no permission — active the moment you found it.</p>
        <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); void post("found", found, "Founded — you're on the network.").then((ok) => { if (ok) setFound({ name: "", purpose: "", wardId: wards[0]?.id ?? "", province: "", city: "", suburb: "" }); }); }}>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="found-name">Agency name</MeyLabel>
            <MeyInput id="found-name" value={found.name} onChange={(e) => setFound({ ...found, name: e.target.value })} placeholder="Khayelitsha Menders" required />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="found-place">Place — province · city · suburb</MeyLabel>
            <div className="grid grid-cols-3 gap-2">
              <MeyInput id="found-province" value={found.province} onChange={(e) => setFound({ ...found, province: e.target.value })} placeholder="Western Cape" aria-label="Province" />
              <MeyInput id="found-city" value={found.city} onChange={(e) => setFound({ ...found, city: e.target.value })} placeholder="Cape Town" aria-label="City" />
              <MeyInput id="found-suburb" value={found.suburb} onChange={(e) => setFound({ ...found, suburb: e.target.value })} placeholder="Observatory" aria-label="Suburb" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="found-ward">Ward (optional)</MeyLabel>
            <MeySelect id="found-ward" value={found.wardId} onChange={(e) => setFound({ ...found, wardId: e.target.value })}>
              <option value="">Place only — no ward</option>
              {wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="found-purpose">Purpose</MeyLabel>
            <MeyTextarea id="found-purpose" rows={2} value={found.purpose} onChange={(e) => setFound({ ...found, purpose: e.target.value })} placeholder="What this agency carries…" />
          </div>
          <MeyButton type="submit" size="sm" disabled={busy === "found"}>{busy === "found" ? "Founding…" : "Found it"}</MeyButton>
        </form>
      </MeyCard>

      <MeyCard className="p-5 text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>Join as a Private Agency</p>
        <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Affiliation without absorption — your identity stays intact.</p>
        <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); void post("apply-private", priv, "Application lodged — you appear as an applicant.").then((ok) => { if (ok) setPriv({ name: "", purpose: "", allianceId: data.alliances[0]?.id ?? "" }); }); }}>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="priv-name">Organisation name</MeyLabel>
            <MeyInput id="priv-name" value={priv.name} onChange={(e) => setPriv({ ...priv, name: e.target.value })} placeholder="Harbour Community Kitchen" required />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="priv-alliance">Apply to</MeyLabel>
            <MeySelect id="priv-alliance" value={priv.allianceId} onChange={(e) => setPriv({ ...priv, allianceId: e.target.value })}>
              {data.alliances.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="priv-purpose">Purpose</MeyLabel>
            <MeyTextarea id="priv-purpose" rows={2} value={priv.purpose} onChange={(e) => setPriv({ ...priv, purpose: e.target.value })} placeholder="Who you are, kept in your own name…" />
          </div>
          <MeyButton type="submit" size="sm" disabled={busy === "apply-private"}>{busy === "apply-private" ? "Applying…" : "Apply"}</MeyButton>
        </form>
      </MeyCard>

      <MeyCard className="p-5 text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>Open a shared campaign</p>
        <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Acts tagged to the campaign pool across the alliance.</p>
        <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); void post("campaign", camp, "Campaign open — pool your acts into it.").then((ok) => { if (ok) setCamp({ title: "", purpose: "", allianceId: "", agencyId: "" }); }); }}>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="camp-title">Campaign title</MeyLabel>
            <MeyInput id="camp-title" value={camp.title} onChange={(e) => setCamp({ ...camp, title: e.target.value })} placeholder="Winter water mains" required />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="camp-scope">Scope</MeyLabel>
            <MeySelect id="camp-scope" value={camp.allianceId ? `a:${camp.allianceId}` : camp.agencyId ? `g:${camp.agencyId}` : ""}
              onChange={(e) => {
                const v = e.target.value;
                setCamp({ ...camp, allianceId: v.startsWith("a:") ? v.slice(2) : "", agencyId: v.startsWith("g:") ? v.slice(2) : "" });
              }}>
              <option value="">My hero only</option>
              {data.alliances.map((a) => <option key={a.id} value={`a:${a.id}`}>Alliance · {a.name}</option>)}
              {data.agencies.filter((g) => g.kind === "ward").map((g) => <option key={g.id} value={`g:${g.id}`}>Agency · {g.name}</option>)}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="camp-purpose">Purpose</MeyLabel>
            <MeyTextarea id="camp-purpose" rows={2} value={camp.purpose} onChange={(e) => setCamp({ ...camp, purpose: e.target.value })} placeholder="The shared job…" />
          </div>
          <MeyButton type="submit" size="sm" disabled={busy === "campaign"}>{busy === "campaign" ? "Opening…" : "Open campaign"}</MeyButton>
        </form>
      </MeyCard>

      {notice && <p className="text-sm font-medium md:col-span-3" style={{ color: "var(--mey-accent2)" }} role="status">{notice}</p>}
      {error && <p role="alert" className="text-sm font-medium md:col-span-3" style={{ color: "var(--mey-danger)" }}>{error}</p>}
    </div>
  );
}
