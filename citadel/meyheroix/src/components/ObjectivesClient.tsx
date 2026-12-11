"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import {
  enqueueAccept,
  enqueueObjective,
  newOpId,
  readActionState,
  sendAccept,
  sendObjective,
  writeActionState,
} from "@/lib/offline";
import { formatNumber } from "@/lib/format";
import type { ChallengeView } from "@/lib/server-data";

/**
 * Challenge acceptance + objective ticks. Accepting starts the journey;
 * each tick mints impact server-side (pending ops queue offline), and the
 * final tick completes the challenge live in any open tab via Realtime.
 */
export default function ObjectivesClient({
  challenge,
  myHeroId,
}: {
  challenge: ChallengeView;
  myHeroId: string | null;
}) {
  const router = useRouter();
  const [accepted, setAccepted] = useState(Boolean(challenge.myProgress));
  const [completed, setCompleted] = useState(challenge.myProgress?.status === "completed");
  const [doneIds, setDoneIds] = useState<string[]>(challenge.myProgress?.doneObjectiveIds ?? []);
  const [queued, setQueued] = useState(false);
  const [mintedNote, setMintedNote] = useState<string | null>(null);

  useEffect(() => {
    if (!myHeroId) return;
    let live = true;
    void readActionState(myHeroId).then((row) => {
      if (!live || !row) return;
      if (row.acceptedChallenges.includes(challenge.id)) setAccepted(true);
      const local = row.doneObjectives.filter((id) =>
        challenge.objectives.some((o) => o.id === id),
      );
      if (local.length) setDoneIds((prev) => [...new Set([...prev, ...local])]);
    });
    return () => {
      live = false;
    };
  }, [challenge.id, challenge.objectives, myHeroId]);

  // Live progress: another tab (or this one after refresh) ticks -> we follow.
  useEffect(() => {
    if (!myHeroId) return;
    const client = getBrowserClient();
    const off = subscribeTableChanges(client, {
      table: "meyheroix_objective_progress",
      channelName: `meyheroix-obj-live-${challenge.id}`,
      filter: `hero_id=eq.${myHeroId}`,
      onEvent: (change) => {
        const rec = change.record as { objective_id?: string };
        if (change.event === "INSERT" && rec.objective_id) {
          setDoneIds((prev) => [...new Set([...prev, rec.objective_id as string])]);
        } else if (change.event === "DELETE" && rec.objective_id) {
          setDoneIds((prev) => prev.filter((id) => id !== rec.objective_id));
        }
      },
    });
    const off2 = subscribeTableChanges(client, {
      table: "meyheroix_challenge_progress",
      channelName: `meyheroix-chal-live-${challenge.id}`,
      filter: `hero_id=eq.${myHeroId}`,
      onEvent: () => router.refresh(),
    });
    return () => {
      off();
      off2();
    };
  }, [myHeroId, router]);

  async function persistLocal(nextDone: string[], nextAccepted: boolean) {
    if (!myHeroId) return;
    const prev = await readActionState(myHeroId).catch(() => null);
    const acceptedSet = new Set(prev?.acceptedChallenges ?? []);
    if (nextAccepted) acceptedSet.add(challenge.id);
    await writeActionState({
      id: myHeroId,
      updated_at: new Date().toISOString(),
      myReactions: prev?.myReactions ?? {},
      doneObjectives: nextDone,
      acceptedChallenges: [...acceptedSet],
    }).catch(() => undefined);
  }

  async function accept() {
    if (!myHeroId) return;
    setAccepted(true);
    void persistLocal(doneIds, true);
    const op = { id: newOpId(), updated_at: new Date().toISOString(), challenge_id: challenge.id };
    const ok = await sendAccept(op);
    if (!ok) {
      await enqueueAccept(op);
      setQueued(true);
    } else {
      router.refresh();
    }
  }

  async function toggle(objectiveId: string, points: number) {
    if (!myHeroId || !accepted) return;
    const done = !doneIds.includes(objectiveId);
    const nextDone = done ? [...doneIds, objectiveId] : doneIds.filter((id) => id !== objectiveId);
    setDoneIds(nextDone);
    void persistLocal(nextDone, true);
    setMintedNote(done ? `+${formatNumber(points)} impact banked` : null);
    const op = { id: newOpId(), updated_at: new Date().toISOString(), objective_id: objectiveId, done };
    const ok = await sendObjective(op);
    if (!ok) {
      await enqueueObjective(op);
      setQueued(true);
    } else {
      const willComplete = nextDone.length >= challenge.objectives.length;
      if (willComplete && !completed) {
        setCompleted(true);
        setMintedNote(`Challenge complete — +${formatNumber(challenge.bonus_points)} bonus impact minted`);
      }
      router.refresh();
    }
  }

  const total = challenge.objectives.length;
  const doneCount = doneIds.length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  if (!myHeroId) {
    return (
      <div className="rounded-[18px] border-2 p-5" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)", color: "var(--mey-text)" }}>
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Accept the challenge to bank objectives — each one mints impact straight into your score.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/challenges/${challenge.slug}`)}`}
          className="mt-4 inline-block rounded-full border-2 px-6 py-2.5 font-bold tracking-wide uppercase"
          style={{
            fontFamily: "var(--mey-font-heading)",
            background: "var(--mey-accent)",
            color: "var(--mey-accent-ink)",
            borderColor: "var(--mey-text)",
            boxShadow: "4px 4px 0 rgba(20,6,9,0.9)",
          }}
        >
          Sign in to accept
        </Link>
      </div>
    );
  }

  return (
    <div>
      {!accepted ? (
        <button
          type="button"
          onClick={() => void accept()}
          data-testid="accept-challenge"
          className="w-full rounded-full border-2 px-6 py-3.5 text-lg font-bold tracking-widest uppercase transition-transform active:scale-[0.99]"
          style={{
            fontFamily: "var(--mey-font-heading)",
            background: "var(--mey-accent)",
            color: "var(--mey-accent-ink)",
            borderColor: "var(--mey-text)",
            boxShadow: "5px 5px 0 rgba(20,6,9,0.9)",
          }}
        >
          Accept challenge
        </button>
      ) : (
        <>
          <div className="flex items-center justify-between font-mono text-[0.72rem] font-bold tracking-[0.14em] uppercase">
            <span style={{ color: "var(--mey-accent2)" }}>
              {completed ? "Challenge complete — BOOM" : `${doneCount}/${total} objectives banked`}
            </span>
            <span style={{ color: "var(--mey-text-muted)" }}>{pct}%</span>
          </div>
          <div
            className="mt-2 h-4 overflow-hidden rounded-full border-2"
            style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface-muted)" }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full transition-all"
              style={{ width: `${pct}%`, background: "var(--mey-accent)" }}
            />
          </div>
        </>
      )}

      <ol className="mt-5 flex flex-col gap-3 p-0">
        {challenge.objectives.map((o) => {
          const done = doneIds.includes(o.id);
          return (
            <li
              key={o.id}
              className="flex items-start gap-3 rounded-2xl border-2 p-4"
              style={{
                borderColor: done ? "var(--mey-accent)" : "var(--mey-line-strong)",
                background: "var(--mey-surface)",
                color: "var(--mey-text)",
                opacity: accepted || done ? 1 : 0.75,
              }}
            >
              <button
                type="button"
                disabled={!accepted}
                onClick={() => void toggle(o.id, o.points)}
                aria-pressed={done}
                aria-label={`${done ? "Untick" : "Tick"} objective: ${o.title}`}
                data-testid={`objective-${o.sort}`}
                className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-base font-black transition-transform active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  borderColor: "var(--mey-text)",
                  background: done ? "var(--mey-accent)" : "transparent",
                  color: done ? "var(--mey-accent-ink)" : "var(--mey-text)",
                  boxShadow: done ? "3px 3px 0 rgba(20,6,9,0.9)" : "none",
                }}
              >
                {done ? "✓" : ""}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className="m-0 font-bold uppercase"
                  style={{
                    fontFamily: "var(--mey-font-heading)",
                    letterSpacing: "0.02em",
                    textDecoration: done ? "line-through" : "none",
                    textDecorationThickness: "2px",
                  }}
                >
                  {o.title}
                </p>
                <p className="m-0 mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  {o.detail}
                </p>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[0.68rem] font-black tracking-widest uppercase"
                style={{
                  background: done ? "var(--mey-accent)" : "var(--mey-surface-muted)",
                  color: done ? "var(--mey-accent-ink)" : "var(--mey-text-muted)",
                  border: "2px solid var(--mey-line-strong)",
                }}
              >
                +{formatNumber(o.points)}
              </span>
            </li>
          );
        })}
      </ol>

      {(mintedNote || queued) && (
        <p className="mt-3 font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent2)" }} role="status">
          {queued ? "Queued offline — will sync" : mintedNote}
        </p>
      )}
      {completed && (
        <p
          className="mt-4 rounded-2xl border-2 p-4 font-bold uppercase"
          style={{
            fontFamily: "var(--mey-font-heading)",
            background: "var(--mey-accent)",
            color: "var(--mey-accent-ink)",
            borderColor: "var(--mey-text)",
            boxShadow: "5px 5px 0 rgba(20,6,9,0.9)",
          }}
        >
          +{formatNumber(challenge.bonus_points)} bonus impact minted — check your Hero Card.
        </p>
      )}
    </div>
  );
}
