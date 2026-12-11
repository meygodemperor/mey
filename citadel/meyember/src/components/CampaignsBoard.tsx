"use client";

import { useEffect, useMemo, useState } from "react";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyTag } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { Campaign, Contribution, Member } from "@/lib/format";
import { formatDay, formatRand, formatWhen } from "@/lib/format";

interface Props {
  campaigns: Campaign[];
  contributions: Contribution[];
  members: Member[];
}

/**
 * CampaignsBoard — Abyss seat. Contributions insert into
 * meyember_contributions and appear in the live ledger immediately;
 * raised totals are always the sum of the register, so a reload
 * shows the same money — because it is the same money.
 */
export default function CampaignsBoard({ campaigns, contributions, members }: Props) {
  const [rows, setRows] = useState<Contribution[]>(contributions);
  const [forms, setForms] = useState<Record<string, { name: string; amount: string; note: string }>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    let saved = "";
    try { saved = localStorage.getItem("meyember-name") ?? ""; } catch { /* private mode */ }
    if (saved) {
      setForms((f) => {
        const next = { ...f };
        for (const c of campaigns) {
          if (!next[c.id]) next[c.id] = { name: saved, amount: "", note: "" };
        }
        return next;
      });
    }
  }, [campaigns]);

  const raisedBy = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.campaign_id, (m.get(r.campaign_id) ?? 0) + r.amount_cents);
    return m;
  }, [rows]);

  const campaignTitle = useMemo(
    () => new Map(campaigns.map((c) => [c.id, c.title])),
    [campaigns],
  );

  const formFor = (id: string) => forms[id] ?? { name: "", amount: "", note: "" };
  const setForm = (id: string, patch: Partial<{ name: string; amount: string; note: string }>) =>
    setForms((f) => ({ ...f, [id]: { ...formFor(id), ...patch } }));

  const contribute = async (campaign: Campaign) => {
    const form = formFor(campaign.id);
    const name = form.name.trim();
    const rand = Number(form.amount.replace(/\s/g, ""));
    if (!name) { setNotes((n) => ({ ...n, [campaign.id]: "Add your name — anonymous buckets are how roofs stay unfixed." })); return; }
    if (!Number.isFinite(rand) || rand <= 0) { setNotes((n) => ({ ...n, [campaign.id]: "That amount won’t stretch a rand. Try R50 or more." })); return; }
    try { localStorage.setItem("meyember-name", name); } catch { /* private mode */ }
    setBusyId(campaign.id);
    const db = getBrowserClient();
    const { data, error } = await db
      .from("meyember_contributions")
      .insert({
        campaign_id: campaign.id,
        contributor_name: name,
        amount_cents: Math.round(rand * 100),
        note: form.note.trim(),
      })
      .select("*")
      .single();
    setBusyId(null);
    if (error) { setNotes((n) => ({ ...n, [campaign.id]: `Contribution failed: ${error.message}` })); return; }
    setRows((r) => [data as Contribution, ...r]);
    setForms((f) => ({ ...f, [campaign.id]: { name, amount: "", note: "" } }));
    setNotes((n) => ({ ...n, [campaign.id]: `${formatRand(Math.round(rand * 100))} into the ${campaign.title} bucket. It's in the ledger →` }));
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
      <div className="grid gap-4">
        {campaigns.map((c) => {
          const raised = raisedBy.get(c.id) ?? 0;
          const pct = c.goal_cents ? Math.min(100, Math.round((raised / c.goal_cents) * 100)) : 0;
          const form = formFor(c.id);
          return (
            <MeyCard key={c.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-heading max-w-xl text-2xl leading-tight font-semibold">{c.title}</h2>
                {c.deadline && <MeyTag variant="outline">By {formatDay(c.deadline)}</MeyTag>}
              </div>
              <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>{c.body}</p>

              <div className="mt-4">
                <div
                  role="img"
                  aria-label={`${pct}% funded: ${formatRand(raised)} of ${formatRand(c.goal_cents)}`}
                  className="h-3 w-full"
                  style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line)" }}
                >
                  <div className="h-full transition-[width] duration-300" style={{ width: `${pct}%`, background: "var(--mey-accent)" }} />
                </div>
                <p className="mt-2 font-mono text-xs tracking-[0.1em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  <strong style={{ color: "var(--mey-accent)" }}>{formatRand(raised)}</strong> raised of {formatRand(c.goal_cents)} · {pct}%
                </p>
              </div>

              <form
                className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-[1.2fr_0.8fr_1fr_auto]"
                style={{ borderColor: "var(--mey-line)" }}
                onSubmit={(e) => { e.preventDefault(); void contribute(c); }}
              >
                <div className="grid gap-1.5">
                  <MeyLabel htmlFor={`cf-name-${c.id}`}>Your name</MeyLabel>
                  <MeyInput
                    id={`cf-name-${c.id}`}
                    list="ember-members-list"
                    placeholder="As the treasurer writes it"
                    value={form.name}
                    onChange={(e) => setForm(c.id, { name: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <MeyLabel htmlFor={`cf-amt-${c.id}`}>Amount (R)</MeyLabel>
                  <MeyInput
                    id={`cf-amt-${c.id}`}
                    inputMode="decimal"
                    placeholder="250"
                    value={form.amount}
                    onChange={(e) => setForm(c.id, { amount: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <MeyLabel htmlFor={`cf-note-${c.id}`}>Note (optional)</MeyLabel>
                  <MeyInput
                    id={`cf-note-${c.id}`}
                    placeholder="For the dry timber…"
                    value={form.note}
                    onChange={(e) => setForm(c.id, { note: e.target.value })}
                  />
                </div>
                <div className="flex items-end">
                  <MeyButton type="submit" disabled={busyId === c.id}>
                    {busyId === c.id ? "Adding…" : "Chip in"}
                  </MeyButton>
                </div>
              </form>
              {notes[c.id] && (
                <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>{notes[c.id]}</p>
              )}
            </MeyCard>
          );
        })}
        <datalist id="ember-members-list">
          {members.map((m) => <option key={m.id} value={m.name} />)}
        </datalist>
        {!campaigns.length && (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No campaigns running. The roof holds — for now.</p>
        )}
      </div>

      <MeyCard className="p-5 lg:sticky lg:top-28">
        <h2 className="font-heading text-xl font-semibold uppercase">Live ledger</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Every contribution, newest first. This is the same register the totals read.
        </p>
        <ol className="mt-4 grid gap-0">
          {rows.slice(0, 14).map((r, i) => (
            <li
              key={r.id}
              className="grid gap-0.5 border-t py-2.5 first:border-t-0 first:pt-0"
              style={{ borderColor: "var(--mey-line)" }}
            >
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span>
                  <strong style={{ color: "var(--mey-accent)" }}>{formatRand(r.amount_cents)}</strong>{" "}
                  <span>{r.contributor_name}</span>
                </span>
                <span className="font-mono text-[0.65rem] tracking-[0.1em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  {formatWhen(r.created_at)}
                </span>
              </p>
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {campaignTitle.get(r.campaign_id) ?? "Campaign"}
                {r.note ? ` — “${r.note}”` : ""}
                {i === 0 ? " · latest" : ""}
              </p>
            </li>
          ))}
          {!rows.length && (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>The ledger is blank. First chip-in writes history.</p>
          )}
        </ol>
      </MeyCard>
    </div>
  );
}
