/**
 * One run as a status row: frozen calls ▸ observed crafts. Shared by the
 * bench board and the manifestation detail.
 */
"use client";

import { MEY_LIKELIHOOD_LABEL, MEY_OUTCOME_KIND_LABEL, nameOf, runObservations, runOutcomes, runPredictions, type MeyAttemptNode, type MeyElementNode } from "@/lib/dev/manifesting";
import GameIcon from "./GameIcon";

export default function BenchRunRow({ attempt, nodes }: { attempt: MeyAttemptNode; nodes: MeyElementNode[] }) {
  const predictions = runPredictions(nodes, attempt);
  const outcomes = runOutcomes(nodes, attempt);
  const observations = runObservations(nodes, attempt);
  return (
    <div className="grid gap-1.5 rounded-lg border border-av-line bg-card p-3 text-left" data-dev-run data-dev-run-id={attempt.id}>
      <p className="m-0 truncate text-sm font-bold">
        {nameOf(nodes, attempt.manifestingId)}{" "}
        <span className="font-normal opacity-60">{attempt.startedAt.slice(0, 10)}</span>
      </p>
      <p className="m-0 flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
        <span className="inline-flex items-center rounded-full border border-av-line px-1.5 py-0.5 opacity-70" title="frozen prediction">
          <GameIcon name="lock" size={11} />
        </span>
        {predictions.length === 0 ? (
          <span className="opacity-60">no call</span>
        ) : (
          predictions.map((p) => (
            <span key={p.id} className="rounded-full border border-av-line px-2 py-0.5 text-xs">
              {nameOf(nodes, p.outcomeId)} · {MEY_LIKELIHOOD_LABEL[p.likelihood]}
            </span>
          ))
        )}
        <span className="font-bold opacity-60">▸</span>
        <span className="inline-flex items-center rounded-full bg-av-ink/10 px-1.5 py-0.5 opacity-70" title="observed">
          <GameIcon name="check" size={11} />
        </span>
        {outcomes.length === 0 ? (
          <span className="opacity-60">nothing</span>
        ) : (
          outcomes.map((o) => (
            <span key={o.id} className="rounded-full bg-av-ink/10 px-2 py-0.5 text-xs">
              {o.name} · {MEY_OUTCOME_KIND_LABEL[o.outcomeKind]}
            </span>
          ))
        )}
        {attempt.surprise && (
          <span className="inline-flex items-center gap-1 rounded-full bg-av-accent/15 px-2 py-0.5 text-xs font-bold" title={attempt.surprise}>
            <GameIcon name="bolt" size={11} /> surprise
          </span>
        )}
      </p>
      {observations.map((o) => (
        <p key={o.id} className="av-fineprint m-0 opacity-70">
          {o.note}
        </p>
      ))}
    </div>
  );
}
