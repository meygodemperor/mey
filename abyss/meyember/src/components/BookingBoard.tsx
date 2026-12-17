"use client";

import { useEffect, useMemo, useState } from "react";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTable, MeyTag } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { Bay, Booking, Member } from "@/lib/format";
import { formatDay, formatHour } from "@/lib/format";

interface Props {
  bays: Bay[];
  members: Member[];
  bookings: Booking[];
  today: string;
}

const START_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const LENGTHS = [1, 2, 3, 4, 6, 8];

/**
 * BookingBoard — Air seat. The form writes a real row to
 * meyember_bookings; overlaps against existing bookings on the same
 * bay/date are checked in the browser before the insert (and the
 * table below re-reads from state seeded by the server). A booked
 * bench survives reloads because it lives in Supabase.
 */
export default function BookingBoard({ bays, members, bookings, today }: Props) {
  const [rows, setRows] = useState<Booking[]>(bookings);
  const [member, setMember] = useState("");
  const [bayId, setBayId] = useState(bays[0]?.id ?? "");
  const [date, setDate] = useState(today);
  const [startHour, setStartHour] = useState(9);
  const [hours, setHours] = useState(2);
  const [project, setProject] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    try { setMember(localStorage.getItem("meyember-name") ?? ""); } catch { /* private mode */ }
  }, []);

  const conflict = useMemo(() => {
    return rows.find(
      (b) =>
        b.bay_id === bayId &&
        b.booking_date === date &&
        startHour < b.start_hour + b.hours &&
        b.start_hour < startHour + hours,
    );
  }, [rows, bayId, date, startHour, hours]);

  const book = async () => {
    if (!member.trim()) { setNote("Pick your name first — an unnamed bench helps nobody."); return; }
    if (conflict) { setNote("That bench is taken then. Nudge the hours or pick another bay."); return; }
    setBusy(true);
    setNote(null);
    const db = getBrowserClient();
    const { data, error } = await db
      .from("meyember_bookings")
      .insert({
        bay_id: bayId,
        member_name: member.trim(),
        booking_date: date,
        start_hour: startHour,
        hours,
        project: project.trim(),
      })
      .select("*")
      .single();
    setBusy(false);
    if (error) { setNote(`Could not book: ${error.message}`); return; }
    try { localStorage.setItem("meyember-name", member.trim()); } catch { /* private mode */ }
    setRows((r) => [...r, data as Booking].sort((a, b) => (a.booking_date + a.start_hour).localeCompare(b.booking_date + b.start_hour)));
    setProject("");
    setNote(`Bench booked — ${member.trim()}, ${formatDay(date)} from ${formatHour(startHour)} for ${hours}h. It's on the board below and stays there.`);
  };

  const upcoming = rows.filter((b) => b.booking_date >= today);

  return (
    <div className="grid gap-5">
      <MeyCard className="p-5">
        <form
          onSubmit={(e) => { e.preventDefault(); void book(); }}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-member">Member</MeyLabel>
            <MeySelect id="bk-member" aria-label="Member booking the bench" value={member} onChange={(e) => setMember(e.target.value)}>
              <option value="">Choose your name…</option>
              {members.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-bay">Bay (workbench)</MeyLabel>
            <MeySelect id="bk-bay" aria-label="Bay to book" value={bayId} onChange={(e) => setBayId(e.target.value)}>
              {bays.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-date">Date</MeyLabel>
            <MeyInput id="bk-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-start">Start</MeyLabel>
            <MeySelect id="bk-start" aria-label="Start hour" value={String(startHour)} onChange={(e) => setStartHour(Number(e.target.value))}>
              {START_HOURS.map((h) => <option key={h} value={h}>{formatHour(h)}</option>)}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-hours">Hours</MeyLabel>
            <MeySelect id="bk-hours" aria-label="Number of hours" value={String(hours)} onChange={(e) => setHours(Number(e.target.value))}>
              {LENGTHS.map((h) => <option key={h} value={h}>{h} hour{h === 1 ? "" : "s"}</option>)}
            </MeySelect>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="bk-project">Project (optional)</MeyLabel>
            <MeyInput id="bk-project" placeholder="Oak bench commission" value={project} onChange={(e) => setProject(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3">
            <MeyButton type="submit" disabled={busy || !bayId}>
              {busy ? "Booking…" : "Reserve the bench"}
            </MeyButton>
            {conflict ? (
              <MeyTag variant="secondary">Clashes with {conflict.member_name} ({formatHour(conflict.start_hour)}–{formatHour(conflict.start_hour + conflict.hours)})</MeyTag>
            ) : bayId ? (
              <MeyTag>Bench free at that time</MeyTag>
            ) : null}
            {note && <span className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{note}</span>}
          </div>
        </form>
      </MeyCard>

      <MeyCard className="p-5">
        <h2 className="font-heading text-2xl font-semibold uppercase">On the board</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Upcoming bench bookings, straight from the register. Reload and they are all still here.
        </p>
        {upcoming.length ? (
          <div className="mt-4">
            <MeyTable
              caption="Upcoming workbench bookings"
              columns={[
                { key: "date", label: "Date" },
                { key: "when", label: "When" },
                { key: "bay", label: "Bay" },
                { key: "member", label: "Member" },
                { key: "project", label: "Project" },
              ]}
              rows={upcoming.map((b) => ({
                date: formatDay(b.booking_date),
                when: `${formatHour(b.start_hour)} · ${b.hours}h`,
                bay: bays.find((x) => x.id === b.bay_id)?.name ?? b.bay_id,
                member: b.member_name,
                project: b.project || "—",
              }))}
            />
          </div>
        ) : (
          <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>Nothing booked yet. Be the first name on the board.</p>
        )}
      </MeyCard>
    </div>
  );
}
