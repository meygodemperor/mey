"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import {
  enqueueObjectiveCheck,
  newOpId,
  sendObjectiveCheck,
  type ObjectiveCheckOp,
} from "@/lib/offline";

/**
 * Quest action cluster (client): accept a quest, tick objectives
 * (offline-first: IndexedDB outbox, then POST — flush drains on
 * reconnect), submit proof, and attest (owner / participant). The
 * second attest closes quorum 2 server-side and settles the market.
 */

export function AcceptQuestButton({
  questId,
  signedIn,
}: {
  questId: string;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    return (
      <MeyButton href={`/login?next=${encodeURIComponent("/quests")}`} size="sm">
        Log in to accept
      </MeyButton>
    );
  }
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <MeyButton
        size="sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const res = await fetch(`/api/quests/${questId}/accept`, { method: "POST" });
            const body = (await res.json().catch(() => ({}))) as { error?: string };
            if (!res.ok) throw new Error(body.error ?? "accept failed");
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Accept failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Accepting…" : "Accept quest"}
      </MeyButton>
      {error && (
        <span role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>
          {error}
        </span>
      )}
    </span>
  );
}

export interface ObjectiveBoardProps {
  acceptanceId: string;
  objectives: Array<{ id: string; label: string }>;
  checkedIds: string[];
  status: string;
  attestKinds: Array<"owner" | "participant">;
  canTrack: boolean; // I am the accepted hero
  canOwnerAttest: boolean; // I own the quest
}

export function ObjectiveBoard(props: ObjectiveBoardProps) {
  const router = useRouter();
  const [checked, setChecked] = useState<Set<string>>(new Set(props.checkedIds));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const done = props.status === "completed";

  async function toggle(objectiveId: string, nextChecked: boolean) {
    const op: ObjectiveCheckOp = {
      id: `${props.acceptanceId}:${objectiveId}`,
      updated_at: new Date().toISOString(),
      acceptance_id: props.acceptanceId,
      objective_id: objectiveId,
      checked: nextChecked,
    };
    setChecked((prev) => {
      const next = new Set(prev);
      if (nextChecked) next.add(objectiveId);
      else next.delete(objectiveId);
      return next;
    });
    // Offline-first: queue in IndexedDB, then send now (flush retries
    // on reconnect if the network is down).
    await enqueueObjectiveCheck(op);
    void sendObjectiveCheck(op).then((ok) => {
      if (ok) router.refresh();
    });
  }

  async function post(path: string, body: Record<string, unknown>, busyKey: string) {
    setBusy(busyKey);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        completed?: boolean;
        settled?: { payoutTotal?: number; already?: boolean } | null;
      };
      if (!res.ok) throw new Error(json.error ?? "request failed");
      if (json.completed) {
        setMessage(
          json.settled?.already
            ? "Quorum met — quest already settled. No points moved twice."
            : `Quorum met! Quest completed and market settled (${json.settled?.payoutTotal ?? 0} pts paid out).`,
        );
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(null);
    }
  }

  const hasOwner = props.attestKinds.includes("owner");
  const hasParticipant = props.attestKinds.includes("participant");

  return (
    <div className="grid gap-3">
      <ul className="grid gap-1.5">
        {props.objectives.map((o, i) => {
          const isChecked = checked.has(o.id);
          return (
            <li key={o.id} className="flex items-center gap-2.5 text-sm">
              <label className="flex cursor-pointer items-center gap-2.5" style={{ color: "var(--mey-text)" }}>
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={!props.canTrack || done}
                  onChange={(e) => void toggle(o.id, e.target.checked)}
                  aria-label={`${o.label}`}
                />
                <span style={isChecked ? { textDecoration: "line-through", opacity: 0.75 } : undefined}>
                  {i + 1}. {o.label}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <p className="font-mono text-[0.68rem]" style={{ color: "var(--mey-text-muted)" }}>
        Proof quorum 2:{" "}
        <span style={{ color: hasOwner ? "var(--mey-accent2)" : undefined }}>
          {hasOwner ? "✓" : "○"} owner attest
        </span>{" "}
        +{" "}
        <span style={{ color: hasParticipant ? "var(--mey-accent2)" : undefined }}>
          {hasParticipant ? "✓" : "○"} participant confirm
        </span>
        {done ? " — complete." : ""}
      </p>

      {error && (
        <p role="alert" className="text-sm" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm font-semibold" style={{ color: "var(--mey-accent2)" }}>
          {message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {props.canTrack && !done && (
          <>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Progress note for the owner…"
              className="min-w-44 flex-1 rounded px-2.5 py-1.5 text-sm"
              style={{
                background: "var(--mey-surface-muted)",
                border: "1px solid var(--mey-line)",
                color: "var(--mey-text)",
              }}
              aria-label="Progress note"
            />
            <MeyButton
              size="sm"
              variant="secondary"
              disabled={busy !== null}
              onClick={() =>
                void post(`/api/acceptances/${props.acceptanceId}/submit`, { progress_note: note }, "submit")
              }
            >
              {busy === "submit" ? "Submitting…" : "Submit proof"}
            </MeyButton>
            {!hasParticipant && (
              <MeyButton
                size="sm"
                disabled={busy !== null}
                onClick={() =>
                  void post(`/api/acceptances/${props.acceptanceId}/attest`, { kind: "participant" }, "participant")
                }
              >
                {busy === "participant" ? "Confirming…" : "Confirm: I did it ✓"}
              </MeyButton>
            )}
          </>
        )}
        {props.canOwnerAttest && !hasOwner && !done && (
          <MeyButton
            size="sm"
            disabled={busy !== null}
            onClick={() =>
              void post(`/api/acceptances/${props.acceptanceId}/attest`, { kind: "owner" }, "owner")
            }
          >
            {busy === "owner" ? "Attesting…" : "Attest as owner ✓"}
          </MeyButton>
        )}
      </div>
      {props.canTrack && (
        <p className="font-mono text-[0.62rem]" style={{ color: "var(--mey-text-muted)" }}>
          Ticks save offline-first (IndexedDB) and sync on reconnect.
        </p>
      )}
    </div>
  );
}

export function LoginLink({ next, children }: { next: string; children: string }) {
  return (
    <Link href={`/login?next=${encodeURIComponent(next)}`} className="underline underline-offset-4">
      {children}
    </Link>
  );
}

export { newOpId };
