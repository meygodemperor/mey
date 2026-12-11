"use client";

import { useState } from "react";
import { MeyButton, MeyConsole, MeyTabs, MeyTabsContent, MeyTabsList, MeyTabsTrigger } from "@meymatrix/ui";
import { BUILD_LOGS, DEPLOYMENTS } from "@/lib/content";

const DOT: Record<string, string> = { ready: "#50e3c2", building: "#f5a623", error: "#ee0000" };

export default function DeploymentsPage() {
  const [tab, setTab] = useState("all");
  const rows = DEPLOYMENTS.filter((d) => tab === "all" || d.env === tab);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-[0.2em] uppercase" style={{ color: "var(--mey-accent)" }}>Projects / storefront-web</p>
          <h1 className="mt-2 font-heading text-5xl font-bold tracking-tight">Deployments</h1>
        </div>
        <MeyButton>New deployment</MeyButton>
      </header>

      <MeyTabs value={tab} onValueChange={setTab}>
        <MeyTabsList aria-label="Deployment environment">
          <MeyTabsTrigger value="all">All</MeyTabsTrigger>
          <MeyTabsTrigger value="production">Production</MeyTabsTrigger>
          <MeyTabsTrigger value="preview">Preview</MeyTabsTrigger>
        </MeyTabsList>
        <MeyTabsContent value={tab}>
          <ul className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)" }}>
            {rows.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-3.5 text-sm last:border-b-0" style={{ borderColor: "var(--mey-line)" }}>
                <span className="size-2 rounded-full" style={{ background: DOT[d.status] }} aria-hidden="true" />
                <span className="font-semibold capitalize">{d.status}</span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>{d.branch}</span>
                <span className="capitalize opacity-70">{d.env}</span>
                <span className="ml-auto flex items-center gap-4">
                  <span className="opacity-70">{d.time} · took {d.duration}</span>
                  <MeyButton size="sm" variant="ghost">Visit →</MeyButton>
                </span>
              </li>
            ))}
            {!rows.length && <li className="px-4 py-8 text-center opacity-70">No deployments here yet.</li>}
          </ul>
        </MeyTabsContent>
      </MeyTabs>

      <section aria-label="Build logs" className="grid gap-3">
        <h2 className="font-heading text-2xl font-bold">Build logs</h2>
        <MeyConsole rows={BUILD_LOGS} counts={{ error: 1, warn: 1, info: 2 }} label="Deployment build logs" />
      </section>
    </div>
  );
}
