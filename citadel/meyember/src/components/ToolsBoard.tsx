"use client";

import { useMemo, useState } from "react";
import {
  MeyButton,
  MeyCard,
  MeyLabel,
  MeySelect,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
  MeyTag,
} from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { Bay, Member, Tool } from "@/lib/format";
import { formatDay } from "@/lib/format";

interface Props {
  bays: Bay[];
  tools: Tool[];
  members: Member[];
}

function statusTag(t: Tool) {
  if (t.status === "available") return <MeyTag>Available</MeyTag>;
  if (t.status === "out") return <MeyTag variant="secondary">Out</MeyTag>;
  return <MeyTag variant="outline">In for service</MeyTag>;
}

/**
 * ToolsBoard — Earth seat. Borrow/return writes straight to
 * meyember_tools: status, borrower, timestamp and due date flip for
 * real and survive reloads. Bay tabs filter the inventory; the
 * "All bays" tab shows everything.
 */
export default function ToolsBoard({ bays, tools, members }: Props) {
  const [rows, setRows] = useState<Tool[]>(tools);
  const [borrower, setBorrower] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of rows) m.set(t.bay_id, (m.get(t.bay_id) ?? 0) + 1);
    return m;
  }, [rows]);

  const availableCount = rows.filter((t) => t.status === "available").length;

  const borrow = async (tool: Tool) => {
    const who = (borrower[tool.id] ?? "").trim();
    if (!who) {
      setNotes((n) => ({ ...n, [tool.id]: "Pick a borrower first — anonymous saws end in tears." }));
      return;
    }
    setBusyId(tool.id);
    const due = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const db = getBrowserClient();
    const { data, error } = await db
      .from("meyember_tools")
      .update({ status: "out", borrowed_by: who, borrowed_at: new Date().toISOString(), due_at: due })
      .eq("id", tool.id)
      .select("*")
      .single();
    setBusyId(null);
    if (error) {
      setNotes((n) => ({ ...n, [tool.id]: `Borrow failed: ${error.message}` }));
      return;
    }
    setRows((r) => r.map((t) => (t.id === tool.id ? (data as Tool) : t)));
    setNotes((n) => ({ ...n, [tool.id]: `${tool.name} is out to ${who} until ${formatDay(due)}. Sign the ledger by the door.` }));
  };

  const giveBack = async (tool: Tool) => {
    setBusyId(tool.id);
    const db = getBrowserClient();
    const { data, error } = await db
      .from("meyember_tools")
      .update({ status: "available", borrowed_by: null, borrowed_at: null, due_at: null })
      .eq("id", tool.id)
      .select("*")
      .single();
    setBusyId(null);
    if (error) {
      setNotes((n) => ({ ...n, [tool.id]: `Return failed: ${error.message}` }));
      return;
    }
    setRows((r) => r.map((t) => (t.id === tool.id ? (data as Tool) : t)));
    setNotes((n) => ({ ...n, [tool.id]: "Back on the shelf. Wipe it down and sign the return column." }));
  };

  const renderTool = (tool: Tool) => (
    <MeyCard key={tool.id} className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-mono text-[0.65rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          {tool.asset_code} · {tool.category}
        </p>
        {statusTag(tool)}
      </div>
      <h3 className="font-heading mt-1 text-xl leading-tight font-semibold">{tool.name}</h3>
      <p className="mt-1 font-mono text-xs tracking-[0.08em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        Condition: {tool.condition}
      </p>

      {tool.status === "available" && (
        <div className="mt-4 grid gap-2">
          <div className="grid gap-1.5">
            <MeyLabel htmlFor={`borrow-${tool.id}`}>Borrower</MeyLabel>
            <MeySelect
              id={`borrow-${tool.id}`}
              aria-label={`Borrower for ${tool.name}`}
              value={borrower[tool.id] ?? ""}
              onChange={(e) => setBorrower((b) => ({ ...b, [tool.id]: e.target.value }))}
            >
              <option value="">Choose a member…</option>
              {members.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
            </MeySelect>
          </div>
          <MeyButton size="sm" onClick={() => void borrow(tool)} disabled={busyId === tool.id}>
            {busyId === tool.id ? "Signing out…" : "Borrow (3 days)"}
          </MeyButton>
        </div>
      )}

      {tool.status === "out" && (
        <div className="mt-4 grid gap-2">
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Held by <span style={{ color: "var(--mey-text)" }}>{tool.borrowed_by}</span>
            {tool.due_at ? <> · due {formatDay(tool.due_at)}</> : null}
          </p>
          <MeyButton size="sm" variant="secondary" onClick={() => void giveBack(tool)} disabled={busyId === tool.id}>
            {busyId === tool.id ? "Signing in…" : "Return to shelf"}
          </MeyButton>
        </div>
      )}

      {tool.status === "maintenance" && (
        <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          In for service — the stewards have it. It will be back on the shelf when it behaves.
        </p>
      )}

      {notes[tool.id] && (
        <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>{notes[tool.id]}</p>
      )}
    </MeyCard>
  );

  const bayPanel = (bayId: string | null) => {
    const list = bayId ? rows.filter((t) => t.bay_id === bayId) : rows;
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map(renderTool)}
        {!list.length && (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No tools shelved here right now.</p>
        )}
      </div>
    );
  };

  return (
    <div className="grid gap-5">
      <p className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        {availableCount} of {rows.length} tools on the shelf · borrow and return write to the live register
      </p>
      <MeyTabs defaultValue="all">
        <MeyTabsList>
          <MeyTabsTrigger value="all">All bays ({rows.length})</MeyTabsTrigger>
          {bays.map((b) => (
            <MeyTabsTrigger key={b.id} value={b.id}>
              {b.name.split(" — ")[0]} ({counts.get(b.id) ?? 0})
            </MeyTabsTrigger>
          ))}
        </MeyTabsList>
        <MeyTabsContent value="all">{bayPanel(null)}</MeyTabsContent>
        {bays.map((b) => (
          <MeyTabsContent key={b.id} value={b.id}>
            <div className="ember-blueprint mb-4 border p-4" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface)" }}>
              <p className="font-heading text-lg font-semibold">{b.name}</p>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{b.notes}</p>
            </div>
            {bayPanel(b.id)}
          </MeyTabsContent>
        ))}
      </MeyTabs>
    </div>
  );
}
