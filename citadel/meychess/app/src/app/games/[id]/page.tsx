"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import Board from "@/components/Board";
import { MeyButton } from "@meymatrix/ui";
import { gamesStore, movesForGame, type MeyChessGameRow, type MeyChessMoveRow } from "@/lib/chess-db";
import { analyzePlies, classifyMove } from "@/lib/stockfish";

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
  const [evals, setEvals] = useState<number[] | null>(null); // cp per ply
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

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

  // Move quality: Stockfish over every position — the start fen plus each
  // fen_after — so every move has a before AND an after eval. The engine is
  // the official stockfish WASM build; grades are the eval swing.
  const runAnalysis = useCallback(async () => {
    if (!moves.length || progress) return;
    const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const positions = [START_FEN, ...moves.map((m) => m.fen_after)];
    setProgress({ done: 0, total: positions.length });
    const results = await analyzePlies(positions, 12, (done, total) => setProgress({ done, total }));
    setEvals(results);
    setProgress(null);
  }, [moves, progress]);

  // The grade of the SHOWN move: the eval swing from the mover's side.
  const grade = useMemo(() => {
    if (!evals || !shown) return null;
    const i = shown.ply - 1;
    const before = evals[i];
    const after = evals[i + 1];
    if (before === undefined || after === undefined) return null;
    const cpl = shown.side === "w" ? before - after : after - before;
    const clamped = Math.max(0, cpl);
    return { ...classifyMove(clamped), cp: after, cpl: clamped };
  }, [evals, shown]);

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
            { label: "First move", Icon: ChevronsLeft, to: () => setPly(moves.length ? 1 : null), disabled: !moves.length || ply === 1 },
            { label: "Previous move", Icon: ChevronLeft, to: () => step(-1), disabled: ply === 1 },
          ].map(({ label, Icon, to, disabled }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              disabled={disabled}
              onClick={to}
              className="rounded border-2 border-ch-ink bg-ch-panel px-4 py-2 text-ch-ink shadow-ch disabled:opacity-40"
            >
              <Icon size={20} />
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
            { label: "Next move", Icon: ChevronRight, to: () => step(1), disabled: ply >= moves.length },
            { label: "Last move", Icon: ChevronsRight, to: () => jump(null), disabled: ply >= moves.length },
          ].map(({ label, Icon, to, disabled }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              disabled={disabled}
              onClick={to}
              className="rounded border-2 border-ch-ink bg-ch-panel px-4 py-2 text-ch-ink shadow-ch disabled:opacity-40"
            >
              <Icon size={20} />
            </button>
          ))}
        </div>
      </div>

      {/* The grading seat: Stockfish over every ply, moves colored by loss. */}
      {moves.length > 0 && (
        <div className="ch-card p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="ch-kicker">Move quality</p>
            {progress ? (
              <p className="ch-move text-xs text-ch-dim">
                Analyzing… {progress.done}/{progress.total}
              </p>
            ) : evals ? (
              grade ? (
                <p className={`ch-move text-xs font-bold ${grade.className}`}>
                  {shown?.san}: {grade.label} · eval{" "}
                  {grade.cp === null
                    ? ""
                    : Math.abs(grade.cp) >= 90000
                      ? "Mate"
                      : `${grade.cp >= 0 ? "+" : ""}${(grade.cp / 100).toFixed(2)}`}
                </p>
              ) : null
            ) : (
              <MeyButton element="sun" size="sm" onClick={() => void runAnalysis()}>
                Analyze game
              </MeyButton>
            )}
          </div>
          {progress && (
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-ch-ink/10">
              <div
                className="h-full rounded-full"
                style={{
                  width: progress.total ? `${(progress.done / progress.total) * 100}%` : "0%",
                  background: "var(--primary)",
                }}
              />
            </div>
          )}
          {evals && (
            <ol className="ch-move flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
              {moves.map((m, i) => {
                const before = evals[i];
                const after = evals[i + 1];
                const cpl = Math.max(
                  0,
                  m.side === "w" ? before - after : after - before,
                );
                const g = classifyMove(cpl);
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => setPly(m.ply)}
                      className={`rounded px-1 font-semibold ${g.className} ${
                        ply === m.ply ? "outline outline-2 outline-ch-accent" : ""
                      }`}
                    >
                      {m.ply % 2 === 1 ? `${Math.ceil(m.ply / 2)}. ` : ""}
                      {m.san}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}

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
  return <Analysis />;
}
