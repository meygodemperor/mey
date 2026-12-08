"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play as PlayIcon } from "lucide-react";
import Board from "@/components/Board";
import { Chess, type Square } from "chess.js";
import {
  abandonMeyChessPhoneGame,
  movesForGame,
  recordMeyChessPhonePly,
  startMeyChessPhoneGame,
  type MeyChessMoveRow,
} from "@/lib/chess-db";
import { LEVELS, engineReply } from "@/lib/engine";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function uciOf(move: { from: string; to: string; promotion?: string }): string {
  return move.from + move.to + (move.promotion ?? "");
}

function resultString(chess: Chess): string {
  if (chess.isCheckmate()) return chess.turn() === "w" ? "0-1" : "1-0";
  return "1/2-1/2";
}

function Play() {
  const chessRef = useRef<Chess | null>(null);
  const gameIdRef = useRef<string | null>(null);
  const [phase, setPhase] = useState<"setup" | "playing">("setup");
  const [side, setSide] = useState<"w" | "b">("w");
  const [level, setLevel] = useState<string>("Casual");
  const [fen, setFen] = useState<string>(START_FEN);
  const [moves, setMoves] = useState<MeyChessMoveRow[]>([]);
  const [thinking, setThinking] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const syncMoves = useCallback(async () => {
    if (!gameIdRef.current) return;
    setMoves(await movesForGame(gameIdRef.current));
  }, []);

  // The engine opens when you take Black.
  const runEngine = useCallback(
    async (levelName: string) => {
      const chess = chessRef.current;
      if (!chess || !gameIdRef.current || chess.isGameOver()) return;
      setThinking(true);
      try {
        const reply = await engineReply(chess.fen(), levelName);
        const mv = chess.move({ from: reply.from, to: reply.to });
        await recordMeyChessPhonePly(gameIdRef.current, chess, mv.san, uciOf(mv), "engine");
        setFen(chess.fen());
        await syncMoves();
        if (chess.isGameOver()) setResult(resultString(chess));
      } finally {
        setThinking(false);
      }
    },
    [syncMoves],
  );

  const onHumanMove = useCallback(
    async (from: string, to: string) => {
      const chess = chessRef.current;
      if (!chess || !gameIdRef.current || thinking || chess.isGameOver()) return;
      let mv;
      try {
        // Auto-queen promotions, like the appliance's default: a pawn
        // reaching the last rank promotes without a picker on the phone.
        const piece = chess.get(from as Square);
        const promo =
          piece?.type === "p" && ((side === "w" && to[1] === "8") || (side === "b" && to[1] === "1"))
            ? "q"
            : undefined;
        mv = chess.move({ from, to, promotion: promo });
      } catch {
        return; // chess.js owns legality; an illegal pair is a no-op
      }
      await recordMeyChessPhonePly(gameIdRef.current, chess, mv.san, uciOf(mv), "human");
      setFen(chess.fen());
      await syncMoves();
      if (chess.isGameOver()) {
        setResult(resultString(chess));
        return;
      }
      await runEngine(level);
    },
    [level, runEngine, syncMoves, thinking],
  );

  async function start() {
    await abandonIfOngoing();
    const id = await startMeyChessPhoneGame({ level, humanColor: side });
    chessRef.current = new Chess();
    gameIdRef.current = id;
    setFen(START_FEN);
    setMoves([]);
    setResult(null);
    setPhase("playing");
    if (side === "b") await runEngine(level); // the appliance opens for Black
  }

  async function newGame() {
    await abandonIfOngoing();
    chessRef.current = null;
    gameIdRef.current = null;
    setPhase("setup");
  }

  const abandonIfOngoing = useCallback(async () => {
    if (gameIdRef.current) {
      await abandonMeyChessPhoneGame(gameIdRef.current);
      gameIdRef.current = null;
    }
  }, []);

  // Leaving the seat mid-game retires the game like the appliance does —
  // abandoned, never lost. (The outbox carries it to the archive.)
  useEffect(() => {
    return () => {
      void abandonIfOngoing();
    };
  }, [abandonIfOngoing]);

  if (phase === "setup") {
    return (
      <section className="grid gap-4">
        <div>
          <p className="ch-kicker">Play on the phone</p>
          <h1 className="ch-h1">
            New <em>game.</em>
          </h1>
          <p className="ch-lede">Same five-level ladder, same archive — plays offline too.</p>
        </div>
        <div className="grid gap-3">
          <div className="flex gap-2">
            {(["w", "b"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSide(s)}
                className={`flex-1 rounded py-3 font-semibold ${
                  side === s ? "bg-ch-accent text-white" : "bg-ch-panel text-ch-ink shadow-ch"
                }`}
              >
                {s === "w" ? "Play White" : "Play Black"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-2">
            {LEVELS.map((name, i) => (
              <button
                key={name}
                type="button"
                onClick={() => setLevel(name)}
                className={`rounded py-3 text-sm font-semibold ${
                  level === name ? "bg-ch-accent text-white" : "bg-ch-panel text-ch-ink shadow-ch"
                }`}
              >
                {i + 1}
                <span className="block text-[0.6rem] font-normal">{name}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void start()}
            className="flex items-center justify-center gap-2 rounded bg-ch-accent py-4 text-lg font-bold text-white shadow-ch"
          >
            <PlayIcon size={20} />
            Start
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="ch-kicker">Play — {level}</p>
          <h1 className="ch-h1">
            {result ? (
              <>
                {result === "1/2-1/2" ? "Draw" : (result === "1-0") === (side === "w") ? "Won" : "Lost"}{" "}
                <em>{result}</em>
              </>
            ) : (
              "Your move"
            )}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void newGame()}
          className="self-start rounded border-2 border-ch-ink bg-ch-panel px-3 py-2 text-sm font-semibold text-ch-ink shadow-ch"
        >
          New game
        </button>
      </div>

      {thinking && (
        <p className="ch-kicker animate-pulse" aria-live="polite">
          MeyChess is thinking…
        </p>
      )}

      <Board
        fen={fen}
        sideToMove={side}
        onMove={thinking || result ? undefined : (from, to) => void onHumanMove(from, to)}
      />

      {moves.length > 0 && (
        <div className="ch-card p-3">
          <p className="ch-kicker mb-2">Moves so far</p>
          <ol className="ch-move flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {moves.map((m) => (
              <li key={m.id}>
                {m.ply % 2 === 1 ? `${Math.ceil(m.ply / 2)}. ` : ""}
                {m.san}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export default function PlayPage() {
  return <Play />;
}
