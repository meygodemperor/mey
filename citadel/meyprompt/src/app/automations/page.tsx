"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MeyCard, MeyIcon } from "@meymatrix/ui";
import { listAutomations, loadOr } from "@/lib/opencode";

interface AutomationLike {
  id?: string;
  name?: string;
  title?: string;
  schedule?: string;
  cron?: string;
  enabled?: boolean;
  status?: string;
}

/** Automations list from the server's experimental automation API. */
export default function AutomationsPage() {
  const [rows, setRows] = useState<AutomationLike[]>([]);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let alive = true;
    loadOr(() => listAutomations(), [] as unknown[]).then((res) => {
      if (!alive) return;
      setLive(res.live);
      setRows((res.data as AutomationLike[]) ?? []);
    });
    return () => { alive = false; };
  }, []);

  return (
    <div className="oc-scroll">
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "36px 28px 48px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <MeyIcon name="clock" size={18} />
          <h1 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Automations</h1>
        </div>
        <p className="oc-muted" style={{ fontSize: 13, margin: "0 0 20px" }}>
          Scheduled sessions the server runs on your behalf. Create one from any session with <code>/automation</code>.
        </p>
        {!live && (
          <p className="oc-muted" style={{ fontSize: 12.5, marginBottom: 14 }}>
            Demo data — the OpenCode server did not answer.{" "}
            <Link href="/settings?tab=server" style={{ color: "var(--mey-accent)" }}>Settings · Server</Link>
          </p>
        )}
        {rows.length === 0 ? (
          <MeyCard>
            <p style={{ fontSize: 13.5, margin: 0 }}>No automations yet.</p>
            <p className="oc-muted" style={{ fontSize: 12.5, marginTop: 6 }}>
              Run <code>/automation</code> in a session prompt to create a scheduled session, or list, pause, resume and delete your project&apos;s automations.
            </p>
          </MeyCard>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {rows.map((r, i) => (
              <MeyCard key={r.id ?? i}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <strong style={{ fontSize: 13.5 }}>{r.name ?? r.title ?? r.id ?? `Automation ${i + 1}`}</strong>
                  {(r.schedule ?? r.cron) && <span className="oc-file-chip">{r.schedule ?? r.cron}</span>}
                  <span className="oc-muted" style={{ marginLeft: "auto", fontSize: 12.5 }}>{r.status ?? (r.enabled === false ? "paused" : "active")}</span>
                </div>
              </MeyCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
