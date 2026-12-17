"use client";

/**
 * OpsPanel — housekeeping dispatch: open tasks with close/reopen for
 * the keeper or the assignee. Tasks are minted by booking-state
 * transitions (check-out → turnover, check-in → refresh), never by hand.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import type { RotaView, TaskView } from "@/lib/board-types";
import { formatDateShort, formatMinutes } from "@/lib/format";
import { KindTag } from "./SeatBits";

function TaskButton({ taskId, done, label }: { taskId: string; done: boolean; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <MeyButton
        size="sm"
        variant={done ? "default" : "outline"}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const res = await fetch("/api/tasks", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ task_id: taskId, done }),
          });
          const json = (await res.json().catch(() => ({}))) as { error?: string };
          setBusy(false);
          if (!res.ok) setError(json.error ?? "request failed");
          else router.refresh();
        }}
      >
        {label}
      </MeyButton>
      {error && (
        <span role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>{error}</span>
      )}
    </span>
  );
}

export function TasksBoard({ tasks }: { tasks: TaskView[] }) {
  const open = tasks.filter((t) => t.status === "queued");
  const done = tasks.filter((t) => t.status === "done");
  return (
    <div className="grid gap-3">
      <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
        Housekeeping dispatch
      </h3>
      {open.length === 0 && (
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          No open tasks. Check a guest out and the turnover appears here.
        </p>
      )}
      {open.map((t) => (
        <article key={t.id} className="flex flex-wrap items-center gap-3 rounded border p-4" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
          <KindTag kind={t.kind} />
          <span className="flex-1 text-sm" style={{ color: "var(--mey-text)" }}>
            <strong>{t.room.name}</strong> · {formatDateShort(t.task_on)}
            {t.assignee ? <span style={{ color: "var(--mey-text-muted)" }}> · {t.assignee.display_name}</span> : <span style={{ color: "var(--mey-accent2)" }}> · unassigned</span>}
          </span>
          <TaskButton taskId={t.id} done label="Mark done" />
        </article>
      ))}
      {done.length > 0 && (
        <p className="m-0 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Done: {done.map((t) => `${t.kind} ${t.room.name}`).join(" · ")}
        </p>
      )}
    </div>
  );
}

export function RotaBoard({ rota }: { rota: RotaView[] }) {
  return (
    <div className="grid gap-3">
      <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
        Staff rota
      </h3>
      {rota.length === 0 && (
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>No shifts on the board.</p>
      )}
      <ul className="grid gap-2">
        {rota.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 rounded border px-4 py-3" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
            <KindTag kind={r.role} />
            <span className="text-sm" style={{ color: "var(--mey-text)" }}>
              <strong>{r.person.display_name}</strong> — {formatDateShort(r.shift_on)}{" "}
              <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                {formatMinutes(r.starts_minutes)}–{formatMinutes(r.ends_minutes)}
              </span>
            </span>
            {r.notes && (
              <span className="flex-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{r.notes}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
