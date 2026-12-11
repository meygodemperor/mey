"use client";

import { useState } from "react";
import { MeyCard, MeyGraphCanvas } from "@meymatrix/ui";
import { INSIGHT_EDGES, INSIGHT_NODES } from "@/lib/content";

const METRICS = [
  { label: "Visitors / day", value: "1.28M", delta: "+8.4%" },
  { label: "Error rate", value: "0.03%", delta: "−0.01%" },
  { label: "P95 latency", value: "214ms", delta: "−18ms" },
  { label: "Active CPU", value: "312h", delta: "+2.1%" },
];

export default function InsightsPage() {
  const [selected, setSelected] = useState("fn");
  const node = INSIGHT_NODES.find((n) => n.id === selected);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-14">
      <header>
        <p className="font-mono text-xs tracking-[0.2em] uppercase" style={{ color: "var(--mey-accent)" }}>Observability / last 24 hours</p>
        <h1 className="mt-2 font-heading text-5xl font-bold tracking-tight">Insights</h1>
      </header>

      <div className="grid gap-px overflow-hidden rounded-xl border sm:grid-cols-4" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-line)" }}>
        {METRICS.map((m) => (
          <div key={m.label} className="grid gap-1 p-5" style={{ background: "var(--mey-surface)" }}>
            <p className="text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>{m.label}</p>
            <p className="font-heading text-3xl font-bold">{m.value}</p>
            <p className="text-sm" style={{ color: "var(--mey-accent)" }}>{m.delta}</p>
          </div>
        ))}
      </div>

      <MeyCard className="p-2">
        <div style={{ height: 420 }}>
          <MeyGraphCanvas nodes={INSIGHT_NODES} edges={INSIGHT_EDGES} value={selected} onSelect={setSelected} label="Request flow graph" />
        </div>
      </MeyCard>

      <p className="text-sm opacity-70">
        Selected: <strong>{INSIGHT_NODES.find((n) => n.id === selected)?.label ?? "—"}</strong>
        {node ? ` · ${node.sub}` : ""}. Requests flow edge → web → functions, then fan out to data and models.
      </p>
    </div>
  );
}
