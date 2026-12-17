"use client";

/**
 * PracticePanel — enrol in a programme track and tick the daily
 * practice (sits, walks, silence hours, training). Every tick is
 * written to the offline outbox FIRST, then flushed to /api/practice;
 * pending ticks from this device overlay the server progress, so a
 * check-in made with no signal still counts here and syncs later.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import type { EnrolmentView, ProgrammeView } from "@/lib/board-types";
import { formatDateShort, formatMinutes } from "@/lib/format";
import { enqueuePractice, practiceStore, type PracticeOp } from "@/lib/offline";
import { KindTag, ProgressBar } from "./SeatBits";

async function postJson(path: string, body: Record<string, unknown>): Promise<string | null> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  return res.ok ? null : json.error ?? "request failed";
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function PracticePanel({
  programmes,
  enrolments,
}: {
  programmes: ProgrammeView[];
  enrolments: EnrolmentView[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState<PracticeOp[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void practiceStore.readAll().then((rows) => {
      if (alive) setPending(rows);
    });
    return () => {
      alive = false;
    };
  }, []);

  function isDone(enrolmentId: string, itemId: string, doneOn: string, serverDone: string[]): boolean {
    const queued = pending.find(
      (p) => p.enrolment_id === enrolmentId && p.item_id === itemId && p.done_on === doneOn,
    );
    if (queued) return queued.checked;
    return serverDone.includes(itemId);
  }

  async function toggle(enrolment: EnrolmentView, itemId: string, doneOn: string) {
    const checked = !isDone(enrolment.id, itemId, doneOn, enrolment.doneItemIds);
    const op: PracticeOp = {
      id: `${enrolment.id}:${itemId}:${doneOn}`,
      updated_at: new Date().toISOString(),
      enrolment_id: enrolment.id,
      item_id: itemId,
      done_on: doneOn,
      checked,
    };
    setPending((prev) => [...prev.filter((p) => p.id !== op.id), op]);
    await enqueuePractice(op);
  }

  async function enrol(programmeId: string) {
    setBusyId(programmeId);
    setError(null);
    const err = await postJson("/api/enrolments", { programme_id: programmeId });
    setBusyId(null);
    if (err) setError(err);
    else router.refresh();
  }

  const enrolledIds = new Set(enrolments.map((e) => e.programme_id));

  return (
    <div className="grid gap-8">
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}

      {enrolments.map((enrolment) => {
        const days = [...new Set(enrolment.programme.items.map((i) => i.day_offset))].sort((a, b) => a - b);
        const queuedHere = pending.filter((p) => p.enrolment_id === enrolment.id).length;
        return (
          <section key={enrolment.id} className="grid gap-4">
            <div className="rounded border p-5" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
              <h3 className="m-0" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
                {enrolment.programme.title}
              </h3>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Started {formatDateShort(enrolment.started_on)} · {enrolment.status}
                {queuedHere > 0 ? ` · ${queuedHere} check-in${queuedHere === 1 ? "" : "s"} queued on this device` : ""}
              </p>
              <div className="mt-3 max-w-md">
                <ProgressBar done={enrolment.doneCount} total={enrolment.totalCount} label={`${enrolment.programme.track} progress`} />
              </div>
            </div>

            {days.map((day) => (
              <div key={day} className="grid gap-2">
                <h4 className="m-0 font-mono text-xs font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
                  Day {day + 1} — {formatDateShort(addDays(enrolment.started_on, day))}
                </h4>
                <ul className="grid gap-2">
                  {enrolment.programme.items
                    .filter((i) => i.day_offset === day)
                    .map((item) => {
                      const doneOn = addDays(enrolment.started_on, item.day_offset);
                      const done = isDone(enrolment.id, item.id, doneOn, enrolment.doneItemIds);
                      const queued = pending.some(
                        (p) => p.enrolment_id === enrolment.id && p.item_id === item.id && p.done_on === doneOn,
                      );
                      return (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center gap-3 rounded border px-4 py-3"
                          style={{
                            background: done ? "color-mix(in srgb, var(--mey-accent) 10%, var(--mey-surface))" : "var(--mey-surface)",
                            borderColor: "var(--mey-line)",
                          }}
                        >
                          <KindTag kind={item.kind} />
                          <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                            {formatMinutes(item.starts_minutes)} · {item.minutes}m
                          </span>
                          <span className="flex-1 text-sm" style={{ color: "var(--mey-text)" }}>
                            {item.title}
                            {queued ? (
                              <span className="ml-2 font-mono text-[0.68rem]" style={{ color: "var(--mey-accent2)" }}>
                                queued here
                              </span>
                            ) : null}
                          </span>
                          <MeyButton
                            size="sm"
                            variant={done ? "default" : "outline"}
                            onClick={() => void toggle(enrolment, item.id, doneOn)}
                            aria-pressed={done}
                          >
                            {done ? "Done ✓" : "Mark done"}
                          </MeyButton>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </section>
        );
      })}

      <section className="grid gap-3">
        <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          Programme tracks
        </h3>
        {programmes.map((p) => (
          <article key={p.id} className="grid gap-2 rounded border p-4" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
            <div className="flex flex-wrap items-center gap-2">
              <strong style={{ color: "var(--mey-text)" }}>{p.title}</strong>
              <KindTag kind={`${p.days} day${p.days === 1 ? "" : "s"}`} />
              <KindTag kind={p.level} />
            </div>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{p.description}</p>
            {enrolledIds.has(p.id) ? (
              <p className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>
                Enrolled — your checklist is above.
              </p>
            ) : (
              <MeyButton
                size="sm"
                variant="secondary"
                disabled={busyId === p.id}
                onClick={() => void enrol(p.id)}
                className="justify-self-start"
              >
                {busyId === p.id ? "Enrolling…" : `Begin ${p.track}`}
              </MeyButton>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
