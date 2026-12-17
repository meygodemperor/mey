"use client";

import { useEffect, useMemo, useState } from "react";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyTag } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { Member, Proposal, Vote } from "@/lib/format";

interface Props {
  proposals: Proposal[];
  votes: Vote[];
  members: Member[];
}

/**
 * CouncilBoard — Sky seat. One voter, one stance per proposal, stored
 * in meyember_votes (unique per voter). Changing your mind updates
 * the same row; the tally always re-reads from the register on load.
 */
export default function CouncilBoard({ proposals, votes, members }: Props) {
  const [rows, setRows] = useState<Vote[]>(votes);
  const [voter, setVoter] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    try { setVoter(localStorage.getItem("meyember-name") ?? ""); } catch { /* private mode */ }
  }, []);

  const counts = useMemo(() => {
    const m = new Map<string, { for: number; against: number }>();
    for (const p of proposals) m.set(p.id, { for: 0, against: 0 });
    for (const v of rows) {
      const c = m.get(v.proposal_id);
      if (c) c[v.stance] += 1;
    }
    return m;
  }, [proposals, rows]);

  const mine = (proposalId: string) =>
    rows.find((v) => v.proposal_id === proposalId && v.voter_name === voter.trim())?.stance ?? null;

  const cast = async (proposal: Proposal, stance: "for" | "against") => {
    const name = voter.trim();
    if (!name) {
      setNotes((n) => ({ ...n, [proposal.id]: "Name yourself first — secret ballots are for parliaments, not workshops." }));
      return;
    }
    try { localStorage.setItem("meyember-name", name); } catch { /* private mode */ }
    setBusyId(proposal.id);
    const db = getBrowserClient();
    const { data, error } = await db
      .from("meyember_votes")
      .upsert(
        { proposal_id: proposal.id, voter_name: name, stance },
        { onConflict: "proposal_id,voter_name" },
      )
      .select("*")
      .single();
    setBusyId(null);
    if (error) {
      setNotes((n) => ({ ...n, [proposal.id]: `Vote could not be recorded: ${error.message}` }));
      return;
    }
    const saved = data as Vote;
    setRows((r) => {
      const rest = r.filter((v) => !(v.proposal_id === saved.proposal_id && v.voter_name === saved.voter_name));
      return [...rest, saved];
    });
    setNotes((n) => ({ ...n, [proposal.id]: `Recorded: ${name} is ${stance === "for" ? "for" : "against"}. It will still be counted after a reload.` }));
  };

  const memberOptions = [...new Set([...members.map((m) => m.name), voter.trim()].filter(Boolean))].sort();

  return (
    <div className="grid gap-4">
      <MeyCard className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid min-w-64 flex-1 gap-1.5 sm:max-w-md">
            <MeyLabel htmlFor="ember-voter">Your name, as the clerk writes it</MeyLabel>
            <MeyInput
              id="ember-voter"
              list="ember-members-list"
              placeholder="Type or pick your name…"
              value={voter}
              onChange={(e) => setVoter(e.target.value)}
            />
            <datalist id="ember-members-list">
              {memberOptions.map((n) => <option key={n} value={n} />)}
            </datalist>
          </div>
          <p className="max-w-sm pb-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            One stance per proposal per name. Change your mind and the same row updates — the tally is the register, not this browser.
          </p>
        </div>
      </MeyCard>

      {proposals.map((p) => {
        const c = counts.get(p.id) ?? { for: 0, against: 0 };
        const total = c.for + c.against;
        const forPct = total ? Math.round((c.for / total) * 100) : 50;
        const myStance = mine(p.id);
        return (
          <MeyCard key={p.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-heading max-w-2xl text-2xl leading-tight font-semibold">{p.title}</h2>
              <div className="flex flex-wrap gap-2">
                <MeyTag variant={p.status === "passed" ? "default" : p.status === "open" ? "secondary" : "outline"}>
                  {p.status === "passed" ? "Passed" : p.status === "open" ? "Open" : "Tabled"}
                </MeyTag>
              </div>
            </div>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Proposed by <span style={{ color: "var(--mey-text)" }}>{p.proposer}</span>
            </p>
            <p className="mt-3 max-w-3xl" style={{ color: "var(--mey-text-muted)" }}>{p.body}</p>

            <div className="mt-5">
              <div
                role="img"
                aria-label={`${c.for} for, ${c.against} against`}
                className="flex h-2.5 w-full max-w-xl"
                style={{ background: "var(--mey-danger)", border: "1px solid var(--mey-line)" }}
              >
                <div className="h-full transition-[width] duration-300" style={{ width: `${forPct}%`, background: "var(--mey-accent)" }} />
              </div>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span>
                  <strong style={{ color: "var(--mey-accent)" }}>{c.for} for</strong>
                  <span style={{ color: "var(--mey-text-muted)" }}> · {c.against} against</span>
                </span>
                <span className="font-mono text-xs tracking-[0.1em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  {myStance ? `Your vote: ${myStance}` : "No vote recorded"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <MeyButton
                variant={myStance === "for" ? "default" : "outline"}
                onClick={() => void cast(p, "for")}
                disabled={busyId === p.id}
                aria-pressed={myStance === "for"}
              >
                Vote for
              </MeyButton>
              <MeyButton
                variant={myStance === "against" ? "destructive" : "outline"}
                onClick={() => void cast(p, "against")}
                disabled={busyId === p.id}
                aria-pressed={myStance === "against"}
              >
                Vote against
              </MeyButton>
              {notes[p.id] && (
                <span className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{notes[p.id]}</span>
              )}
            </div>
          </MeyCard>
        );
      })}
      {!proposals.length && (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No proposals before the council. Enjoy the silence.</p>
      )}
    </div>
  );
}
