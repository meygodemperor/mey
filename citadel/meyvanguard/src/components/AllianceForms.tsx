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
export default function AllianceForms({ data, wards }: { data: AllianceData; wards: WardLine[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [found, setFound] = useState({ name: "", purpose: "", wardId: wards[0]?.id ?? "" });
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
        <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); void post("found", found, "Founded — you're on the network.").then((ok) => { if (ok) setFound({ name: "", purpose: "", wardId: wards[0]?.id ?? "" }); }); }}>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="found-name">Agency name</MeyLabel>
            <MeyInput id="found-name" value={found.name} onChange={(e) => setFound({ ...found, name: e.target.value })} placeholder="Khayelitsha Menders" required />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="found-ward">Ward</MeyLabel>
            <MeySelect id="found-ward" value={found.wardId} onChange={(e) => setFound({ ...found, wardId: e.target.value })}>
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
