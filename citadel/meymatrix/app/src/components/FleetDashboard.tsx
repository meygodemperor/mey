"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export interface FleetState {
  home: Record<string, string>;
  lastSeen: Record<string, number>;
  starting: string[];
  apps: { key: string; fqdn: string; node: string }[];
}

function ago(ts: number | undefined): string {
  if (!ts) return "never";
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
}

/**
 * Sky-seat fleet board: per-app serving node, live state from the wake
 * daemon (via /fleet-state), and wake/stop commands (via /api/fleet,
 * which the signed-in server route bridges to the token-gated daemon).
 */
export function FleetDashboard({ initial }: { initial: FleetState | null }) {
  const router = useRouter();
  const [state, setState] = useState<FleetState | null>(initial);
  const [busy, setBusy] = useState<string>("");
  const [note, setNote] = useState<string>("");

  useEffect(() => {
    setState(initial);
  }, [initial]);

  async function cmd(slug: string, action: "start" | "stop" | "warm") {
    setBusy(`${slug}:${action}`);
    setNote("");
    try {
      const res = await fetch("/api/fleet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, action }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        text?: string;
        error?: string;
      };
      setNote(
        body.ok
          ? `${slug}: ${body.text || action} — refreshing…`
          : `${slug}: ${body.error || body.text || "command failed"}`,
      );
    } catch (e) {
      setNote(`${slug}: ${String(e)}`);
    }
    setBusy("");
    router.refresh();
  }

  if (!state || !state.apps) {
    return (
      <p style={{ color: "var(--mey-text-muted)" }}>
        Fleet state is unreachable right now — the wake daemon may be restarting. Refresh in a
        moment.
      </p>
    );
  }

  const starting = new Set(state.starting ?? []);
  const apps = [...state.apps].sort((a, b) => a.key.localeCompare(b.key));

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.refresh()}
          className="rounded-full border px-4 py-1.5 text-sm font-semibold"
          style={{ borderColor: "var(--mey-border, rgba(128,128,128,.4))" }}
        >
          Refresh
        </button>
        <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {apps.length} apps · {starting.size} starting
        </span>
      </div>
      {note ? (
        <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {note}
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr style={{ color: "var(--mey-text-muted)" }}>
              <th className="py-2 pr-4 text-left font-semibold">app</th>
              <th className="py-2 pr-4 text-left font-semibold">serving node</th>
              <th className="py-2 pr-4 text-left font-semibold">state</th>
              <th className="py-2 pr-4 text-left font-semibold">last touched</th>
              <th className="py-2 text-left font-semibold">command</th>
            </tr>
          </thead>
          <tbody>
            {apps.map((app) => {
              const node = state.home?.[app.key] || app.node;
              const isStarting = starting.has(app.key);
              const touched = state.lastSeen?.[app.key];
              const recent = touched ? Date.now() - touched < 900000 : false;
              return (
                <tr key={app.key} className="border-t" style={{ borderColor: "rgba(128,128,128,.25)" }}>
                  <td className="py-2 pr-4">
                    <a className="font-semibold underline underline-offset-4" href={`https://${app.fqdn}/`}>
                      {app.fqdn}
                    </a>{" "}
                    <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                      {app.key}
                    </span>
                  </td>
                  <td className="py-2 pr-4 font-mono text-xs">{node}</td>
                  <td
                    className="py-2 pr-4 font-semibold"
                    style={{ color: isStarting ? "#c98a1b" : recent ? "#2e9e5b" : undefined, opacity: recent || isStarting ? 1 : 0.55 }}
                  >
                    {isStarting ? "starting…" : recent ? "active" : "idle/offline"}
                  </td>
                  <td className="py-2 pr-4 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {ago(touched)}
                  </td>
                  <td className="py-2">
                    <span className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy !== ""}
                        onClick={() => cmd(app.key, "start")}
                        className="rounded-full px-3 py-1 text-xs font-bold disabled:opacity-40"
                        style={{ background: "#44ffff", color: "#04222b" }}
                      >
                        {busy === `${app.key}:start` ? "waking…" : "Wake"}
                      </button>
                      <button
                        type="button"
                        disabled={busy !== ""}
                        onClick={() => cmd(app.key, "stop")}
                        className="rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-40"
                        style={{ borderColor: "rgba(128,128,128,.5)" }}
                      >
                        {busy === `${app.key}:stop` ? "stopping…" : "Stop"}
                      </button>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
        Wake points the app at the first node with room (vps &gt; naspi &gt; chesspi) and starts it
        behind the “waking up” page. Stop frees its slot for the next cold app.
      </p>
    </section>
  );
}
