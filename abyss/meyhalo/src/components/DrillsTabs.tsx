"use client";

import type { ReactNode } from "react";
import { MeyCard, MeyTable, MeyTabs, MeyTabsContent, MeyTabsList, MeyTabsTrigger, MeyTag } from "@meymatrix/ui";
import { COMPLETIONS, CREW, DRILL_IDS, DRILL_NAMES, DRILL_SESSIONS, DRILL_SYLLABUS } from "@/lib/content";

const crewName = (id: string) => CREW.find((c) => c.id === id)?.name ?? id;

/**
 * DrillsTabs — the Fire page's three panels: upcoming sessions, the
 * completions ledger, and the four-stage syllabus.
 */
export default function DrillsTabs() {
  const completionRows = CREW.map((member) => {
    const marks = COMPLETIONS[member.id] ?? [];
    const done = marks.filter(Boolean).length;
    const row: Record<string, ReactNode> = { crew: member.name, station: member.station, progress: `${done} / ${DRILL_IDS.length}` };
    DRILL_IDS.forEach((d, i) => {
      row[d] = marks[i] ? (
        <span aria-label="proved" style={{ color: "var(--mey-accent)", fontWeight: 700 }}>✓</span>
      ) : (
        <span aria-label="not yet proved" style={{ color: "var(--mey-text-muted)" }}>—</span>
      );
    });
    return row;
  });

  return (
    <MeyTabs defaultValue="sessions">
      <MeyTabsList aria-label="Drills panels">
        <MeyTabsTrigger value="sessions">Sessions</MeyTabsTrigger>
        <MeyTabsTrigger value="completions">Completions</MeyTabsTrigger>
        <MeyTabsTrigger value="syllabus">Syllabus</MeyTabsTrigger>
      </MeyTabsList>

      <MeyTabsContent value="sessions">
        <div className="grid gap-4 pt-6 sm:grid-cols-2">
          {DRILL_SESSIONS.map((d) => (
            <MeyCard key={d.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-heading text-xl leading-tight font-semibold">{d.name}</h3>
                <MeyTag>{d.spots} spots left</MeyTag>
              </div>
              <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>{d.blurb}</p>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>When</dt>
                <dd>{d.when} · {d.duration}</dd>
                <dt className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Where</dt>
                <dd>{d.station}</dd>
                <dt className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Marshal</dt>
                <dd>{d.marshal}</dd>
              </dl>
            </MeyCard>
          ))}
        </div>
      </MeyTabsContent>

      <MeyTabsContent value="completions">
        <div className="pt-6">
          <p className="mb-4 max-w-2xl text-sm" style={{ color: "var(--mey-text-muted)" }}>
            The season ledger, kept by Marta in the minute book and argued over at muster. A tick means the
            hand has proved that drill under a marshal&apos;s eye; a dash means the season still owes them a morning.
          </p>
          <MeyTable
            caption="Drill completions by crew member"
            columns={[
              { key: "crew", label: "Crew" },
              ...DRILL_IDS.map((d) => ({ key: d, label: DRILL_NAMES[d], align: "center" as const })),
              { key: "progress", label: "Proved", align: "end" },
            ]}
            rows={completionRows}
          />
          <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Still to prove: Bram Marsh (two proved, four to go), Finn Aldercroft&apos;s bearings walk, and
            Cleo Duarte&apos;s fog codes. The January ice will not wait for any of them.
          </p>
        </div>
      </MeyTabsContent>

      <MeyTabsContent value="syllabus">
        <ol className="grid gap-4 pt-6 sm:grid-cols-2">
          {DRILL_SYLLABUS.map((s) => (
            <li key={s.stage}>
              <MeyCard className="h-full">
                <p className="font-mono text-xs font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>{s.stage}</p>
                <h3 className="font-heading mt-2 text-2xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>{s.body}</p>
              </MeyCard>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Four stages {crewName("lindqvist").split(" ")[0]} wrote on one winter evening took four seasons to finish. Nobody minds. The coast is patient; the drills are not.
        </p>
      </MeyTabsContent>
    </MeyTabs>
  );
}
