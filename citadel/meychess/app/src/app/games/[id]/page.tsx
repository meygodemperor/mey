"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import Board from "@/components/Board";
import RequireOwner from "@/components/RequireOwner";
import { gamesStore, movesForGame, type MeyChessGameRow, type MeyChessMoveRow } from "@/lib/chess-db";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function seconds(deltaMs: number): string {
  return `${(deltaMs / 1000).toFixed(1)}s`;
}

function Analysis() {
  const params = useParams<{ id: string }>();
  const gameId = params.id;
  const [game, setGame] = useState<MeyChessGameRow | null>(null);
  const [moves, setMoves] = useState<MeyChessMoveRow[]>([]);
  const [ply, setPly] = useState<number | null>(null); // shown ply, 1-based

  useEffect(() => {
    void gamesStore.read(gameId).then((g) => setGame(g ?? null));
    void movesForGame(gameId).then((rows) => {
      setMoves(rows);
      setPly(rows.length); // open on the latest position
    });
    const onSync = () => {
      void gamesStore.read(gameId).then((g) => setGame(g ?? null));
      void movesForGame(gameId).then((rows) => setMoves(rows));
    };
    window.addEventListener("mey-sync", onSync);
    return () => window.removeEventListener("mey-sync", onSync);
  }, [gameId]);

  const shown = ply === null ? null : (moves[ply - 1] ?? null);
  const fen = shown ? shown.fen_after : START_FEN;
  const highlight = useMemo(
    () => (shown ? { from: shown.uci.slice(0, 2), to: shown.uci.slice(2, 4) } : null),
    [shown],
  );

  // Think time: the gap between this move and the previous one.
  const think = useMemo(() => {
    if (!shown || ply === null || ply === 1) return null;
    const prev = moves[ply - 2];
    const delta = new Date(shown.moved_at).getTime() - new Date(prev.moved_at).getTime();
    return delta > 0 ? seconds(delta) : null;
  }, [shown, ply, moves]);

  const jump = useCallback((n: number | null) => setPly(n ?? moves.length), [moves.length]);

  if (!game || ply === null) return <p className="ch-lede px-1 py-10">One moment…</p>;

  const title =
    game.status === "finished"
      ? game.result === "1/2-1/2"
        ? "Draw"
        : (game.result === "1-0") === (game.human_color === "w")
          ? "Won"
          : "Lost"
      : game.status === "abandoned"
        ? "Abandoned"
        : "In play";
  const step = (d: number) => setPly(Math.max(0, Math.min(moves.length, (ply ?? 0) + d)));

  return (
    <section className="grid gap-4">
      <div>
        <p className="ch-kicker">Analysis</p>
        <h1 className="ch-h1">
          {title} <em>{game.result ?? ""}</em>
        </h1>
        <p className="ch-lede">
          {game.level} · you played {game.human_color === "w" ? "White" : "Black"} ·{" "}
          {game.device === "chesspi" ? "appliance" : "phone"} · {game.takebacks} takeback
          {game.takebacks === 1 ? "" : "s"}
        </p>
      </div>

      <Board fen={fen} highlight={highlight} />

      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          {[
            { label: "⏮", to: () => setPly(moves.length ? 1 : null), disabled: !moves.length || ply === 1 },
            { label: "◀", to: () => step(-1), disabled: ply === 1 },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              disabled={b.disabled}
              onClick={b.to}
              className="rounded border-2 border-ch-ink bg-ch-panel px-4 py-2 text-ch-ink shadow-ch disabled:opacity-40"
            >
              {b.label}
            </button>
          ))}
        </div>
        <p className="ch-move text-sm text-ch-dim">
          {moves.length === 0
            ? "No moves"
            : shown
              ? `Ply ${shown.ply} · ${shown.actor === "human" ? "you" : "MeyChess"} · ${think ?? "—"}`
              : "Start position"}
        </p>
        <div className="flex gap-2">
          {[
            { label: "▶", to: () => step(1), disabled: ply >= moves.length },
            { label: "⏭", to: () => jump(null), disabled: ply >= moves.length },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              disabled={b.disabled}
              onClick={b.to}
              className="rounded border-2 border-ch-ink bg-ch-panel px-4 py-2 text-ch-ink shadow-ch disabled:opacity-40"
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {moves.length > 0 && (
        <div className="ch-card p-3">
          <p className="ch-kicker mb-2">Moves — tap to jump</p>
          <ol className="ch-move flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
            {moves.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setPly(m.ply)}
                  className={`rounded px-1 ${
                    ply === m.ply ? "bg-ch-accent text-white" : "text-ch-ink hover:bg-ch-panel-hi"
                  }`}
                >
                  {m.ply % 2 === 1 ? `${Math.ceil(m.ply / 2)}. ` : ""}
                  {m.san}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      {game.pgn && (
        <div className="ch-card p-3">
          <p className="ch-kicker mb-2">PGN</p>
          <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-xs text-ch-ink">{game.pgn}</pre>
        </div>
      )}

      <div>
        <Link href="/games" className="ch-kicker">
          ‹ The archive
        </Link>
      </div>
    </section>
  );
}

export default function AnalysisPage() {
  return (
    <RequireOwner>
      <Analysis />
    </RequireOwner>
  );
}
