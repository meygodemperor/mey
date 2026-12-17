"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import { formatPts } from "@/lib/format";
import { PoolBar } from "./QuestBits";
import type { PoolView, StakeRow } from "@/lib/types";

/**
 * Market panel per quest (client): derived odds bar, escrow stake form
 * (side + points), my position, and settle actions. Settlement itself
 * is one RPC — replaying it returns already-settled and moves nothing.
 */

export interface StakePanelProps {
  questId: string;
  questTitle: string;
  pool: PoolView;
  signedIn: boolean;
  balance: number;
  myStake: StakeRow | null;
  isOpen: boolean;
  isOwner: boolean;
  /** Stake exclusion: the accepting hero may not stake on their own run. */
  isAcceptingHero?: boolean;
  hasCompletedAcceptance: boolean;
  settledOutcome: "completed" | "failed" | null;
}

export function StakePanel(props: StakePanelProps) {
  const router = useRouter();
  const [side, setSide] = useState<"completed" | "failed">("completed");
  const [points, setPoints] = useState("25");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function post(path: string, body: Record<string, unknown>, key: string) {
    setBusy(key);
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
        already?: boolean;
        payoutTotal?: number;
        winners?: number;
        balanceAfter?: number;
      };
      if (!res.ok) throw new Error(json.error ?? "request failed");
      if (key === "stake") {
        setMessage(`Staked. Escrow debited — balance now ${formatPts(json.balanceAfter ?? 0)}.`);
      } else if (json.already) {
        setMessage("Already settled — the RPC refused a second payout. Double-settle is impossible.");
      } else {
        setMessage(`Settled: ${formatPts(json.payoutTotal ?? 0)} paid to ${json.winners ?? 0} winning stake(s).`);
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-3">
      <PoolBar pool={props.pool} />

      {props.myStake && (
        <p className="font-mono text-xs" style={{ color: "var(--mey-text)" }}>
          Your call:{" "}
          <strong style={{ color: props.myStake.side === "completed" ? "var(--mey-accent)" : "var(--mey-danger)" }}>
            {props.myStake.side}
          </strong>{" "}
          · {formatPts(props.myStake.points)} ·{" "}
          <span style={{ color: "var(--mey-text-muted)" }}>{props.myStake.status}</span>
        </p>
      )}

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

      {props.signedIn && props.isOpen && (props.isOwner || props.isAcceptingHero) && (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          {props.isOwner
            ? "You own this quest — owners can't stake on their own market."
            : "You're running this quest — the accepting hero can't stake on it."}
        </p>
      )}

      {props.signedIn && props.isOpen && !props.myStake && !props.isOwner && !props.isAcceptingHero && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void post(
              "/api/stakes",
              {
                quest_id: props.questId,
                side,
                points: Number.parseInt(points, 10),
                client_op_id: crypto.randomUUID(),
              },
              "stake",
            );
          }}
        >
          <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Call it
            <select
              value={side}
              onChange={(e) => setSide(e.target.value as "completed" | "failed")}
              className="rounded px-2 py-2 text-sm"
              style={{
                background: "var(--mey-surface-muted)",
                border: "1px solid var(--mey-line)",
                color: "var(--mey-text)",
              }}
              aria-label="Stake side"
            >
              <option value="completed">✓ It lands</option>
              <option value="failed">✗ It flops</option>
            </select>
          </label>
          <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Points (balance {formatPts(props.balance)})
            <input
              type="number"
              min={1}
              max={props.balance}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className="w-24 rounded px-2 py-2 text-sm"
              style={{
                background: "var(--mey-surface-muted)",
                border: "1px solid var(--mey-line)",
                color: "var(--mey-text)",
              }}
              aria-label="Stake points"
            />
          </label>
          <MeyButton type="submit" size="sm" disabled={busy !== null}>
            {busy === "stake" ? "Escrowing…" : "Stake points"}
          </MeyButton>
        </form>
      )}

      {!props.signedIn && props.isOpen && (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href={`/login?next=${encodeURIComponent("/market")}`} className="underline underline-offset-4">
            Log in
          </Link>{" "}
          to stake in-app points on this quest. (Points are in-app only.)
        </p>
      )}

      {props.signedIn && !props.settledOutcome && (
        <div className="flex flex-wrap gap-2">
          {props.hasCompletedAcceptance && (
            <MeyButton
              size="sm"
              variant="secondary"
              disabled={busy !== null}
              onClick={() => void post(`/api/quests/${props.questId}/settle`, { outcome: "completed" }, "settle-completed")}
            >
              {busy === "settle-completed" ? "Settling…" : "Settle: quest landed ✓"}
            </MeyButton>
          )}
          {props.isOwner && (
            <MeyButton
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => void post(`/api/quests/${props.questId}/settle`, { outcome: "failed" }, "settle-failed")}
            >
              {busy === "settle-failed" ? "Settling…" : "Declare failed + settle ✗"}
            </MeyButton>
          )}
        </div>
      )}
      {props.settledOutcome && (
        <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Settled {props.settledOutcome} — payouts are final and replay-proof.
        </p>
      )}
    </div>
  );
}
