"use client";

import { useEffect, useMemo, useState } from "react";
import { MeyButton, MeyCard, MeyLabel, MeySelect, MeyTag } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { Enrolment, Member, WorkshopClass } from "@/lib/format";
import { formatRand, formatWhen } from "@/lib/format";

interface Props {
  classes: WorkshopClass[];
  enrolments: Enrolment[];
  members: Member[];
  bayName: Record<string, string>;
}

/**
 * ClassesBoard — Fire seat. Enrolment writes to meyember_enrolments
 * (one seat per member per class) and survives reloads because it
 * lives in Supabase, not in state. Picking your enrolled name again
 * is a no-op the database rejects politely (unique constraint).
 */
export default function ClassesBoard({ classes, enrolments, members, bayName }: Props) {
  const [rows, setRows] = useState<Enrolment[]>(enrolments);
  const [mine, setMine] = useState<string>("");
  useEffect(() => {
    try { setMine(localStorage.getItem("meyember-name") ?? ""); } catch { /* private mode */ }
  }, []);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const byClass = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const e of rows) {
      const list = m.get(e.class_id) ?? [];
      list.push(e.member_name);
      m.set(e.class_id, list);
    }
    return m;
  }, [rows]);

  const enrol = async (cls: WorkshopClass) => {
    const name = mine.trim();
    if (!name) {
      setNotes((n) => ({ ...n, [cls.id]: "Pick your name first — the register needs a hand to write." }));
      return;
    }
    try { localStorage.setItem("meyember-name", name); } catch { /* private mode */ }
    setBusyId(cls.id);
    const db = getBrowserClient();
    const { data, error } = await db
      .from("meyember_enrolments")
      .insert({ class_id: cls.id, member_name: name })
      .select("*")
      .single();
    setBusyId(null);
    if (error) {
      setNotes((n) => ({
        ...n,
        [cls.id]: error.code === "23505" ? `${name} is already on the register for this class.` : `Could not enrol: ${error.message}`,
      }));
      return;
    }
    setRows((r) => [...r, data as Enrolment]);
    setNotes((n) => ({ ...n, [cls.id]: `Seat booked for ${name}. See you at the bench.` }));
  };

  return (
    <div className="grid gap-4">
      <MeyCard className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="ember-enrol-name">Your name, for the register</MeyLabel>
            <MeySelect
              id="ember-enrol-name"
              aria-label="Your name, for the register"
              value={mine}
              onChange={(e) => setMine(e.target.value)}
            >
              <option value="">Choose your name…</option>
              {members.map((m) => (
                <option key={m.id} value={m.name}>{m.name}</option>
              ))}
            </MeySelect>
          </div>
          <p className="max-w-sm pb-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Enrolments write straight to the workshop register — pick a class, claim a seat, reload the page and it is still yours.
          </p>
        </div>
      </MeyCard>

      {classes.map((cls) => {
        const enrolled = byClass.get(cls.id) ?? [];
        const seatsLeft = cls.capacity - enrolled.length;
        const full = seatsLeft <= 0;
        const already = mine.trim() !== "" && enrolled.includes(mine.trim());
        const pct = cls.capacity ? Math.min(100, Math.round((enrolled.length / cls.capacity) * 100)) : 0;
        return (
          <MeyCard key={cls.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[0.68rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
                  {formatWhen(cls.starts_at)} · {cls.duration_hours}h · {cls.bay_id ? bayName[cls.bay_id] ?? cls.bay_id : "Room TBC"}
                </p>
                <h2 className="font-heading mt-1 text-2xl leading-tight font-semibold">{cls.title}</h2>
                <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  with <span style={{ color: "var(--mey-text)" }}>{cls.instructor}</span> · {cls.level} · {formatRand(cls.price_cents)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <MeyTag variant="outline">{cls.level}</MeyTag>
                <MeyTag variant={full ? "secondary" : "default"}>{full ? "Full" : `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left`}</MeyTag>
              </div>
            </div>
            <p className="mt-3 max-w-3xl" style={{ color: "var(--mey-text-muted)" }}>{cls.description}</p>

            <div className="mt-4">
              <div
                role="img"
                aria-label={`${enrolled.length} of ${cls.capacity} seats taken`}
                className="h-2.5 w-full max-w-md"
                style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line)" }}
              >
                <div className="h-full transition-[width] duration-300" style={{ width: `${pct}%`, background: "var(--mey-accent)" }} />
              </div>
              <p className="mt-2 font-mono text-xs tracking-[0.1em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                {enrolled.length} enrolled{enrolled.length ? ` — ${enrolled.join(", ")}` : ""}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <MeyButton
                onClick={() => void enrol(cls)}
                disabled={full || busyId === cls.id}
                aria-pressed={already}
              >
                {busyId === cls.id ? "Enrolling…" : already ? "On the register ✓" : full ? "Class full" : "Enrol me"}
              </MeyButton>
              {notes[cls.id] && (
                <span className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{notes[cls.id]}</span>
              )}
            </div>
          </MeyCard>
        );
      })}
      {!classes.length && (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No classes on the board. The chalk ran out — check back Thursday.</p>
      )}
    </div>
  );
}
