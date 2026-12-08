"use client";

import { useCallback, useEffect, useState } from "react";
import Board from "@/components/Board";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { boardAfter, currentMeyChessGame, movesForGame, type MeyChessGameRow, type MeyChessMoveRow } from "@/lib/chess-db";
import { kickMeyFlush } from "@meymatrix/pwa/sync";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function Live() {
  const [game, setGame] = useState<MeyChessGameRow | null>(null);
  const [moves, setMoves] = useState<MeyChessMoveRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const current = await currentMeyChessGame("chesspi");
    setGame(current);
    setMoves(current ? await movesForGame(current.id) : []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    void refresh();
    // Realtime: the appliance's next move arrives the moment the Pi pushes
    // it — the archive is anon-readable (writes stay locked), so the
    // publishable key subscribes directly. The poll stays as the net.
    const client = getBrowserClient();
    const channel = client
      .channel("meychess-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "meychess_moves" },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "meychess_games" },
        () => void refresh(),
      )
      .subscribe();
    const clock = setInterval(() => {
      if (navigator.onLine) kickMeyFlush();
      void refresh();
    }, 2500);
    const onSync = () => void refresh();
    window.addEventListener("mey-sync", onSync);
    return () => {
      clearInterval(clock);
      window.removeEventListener("mey-sync", onSync);
      void client.removeChannel(channel);
    };
  }, [refresh]);

  if (!loaded) return <p className="ch-lede px-1 py-10">One moment…</p>;

  const last = moves[moves.length - 1] ?? null;
  const fen = last ? last.fen_after : START_FEN;
  const thinking =
    game?.status === "ongoing" && (!last ? game.human_color === "b" : last.actor === "human");
  // The row's ply_count is the authority (the mirror fills in as it pulls).
  const moveNo = Math.max(Math.ceil(moves.length / 2), Math.ceil((game?.ply_count ?? 0) / 2));

  return (
    <section className="grid gap-4">
      <div>
        <p className="ch-kicker">Live — the appliance speaks</p>
        <h1 className="ch-h1">
          {game ? (
            <>
              Move {moveNo || 1} · {game.human_color === "w" ? "you play White" : "you play Black"}
            </>
          ) : (
            "No game on the board"
          )}
        </h1>
        {game ? (
          <p className="ch-lede">
            Level {game.level} · {game.ply_count} plies played
            {game.result ? ` · ${game.result}` : ""}
          </p>
        ) : (
          <p className="ch-lede">Start a game on the appliance — it appears here as it plays.</p>
        )}
      </div>

      {thinking && (
        <p className="ch-kicker animate-pulse" aria-live="polite">
          MeyChess is thinking…
        </p>
      )}

      <Board fen={fen} highlight={last ? { from: last.uci.slice(0, 2), to: last.uci.slice(2, 4) } : null} />

      {moves.length > 0 && (
        <div className="ch-card p-3">
          <p className="ch-kicker mb-2">Moves so far</p>
          <ol className="ch-move flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {moves.slice(-12).map((m, i) => (
              <li key={m.id}>
                {m.ply % 2 === 1 ? `${Math.ceil(m.ply / 2)}. ` : ""}
                {m.san}
                {i === Math.min(moves.length, 12) - 1 && m === last ? " ●" : ""}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export default function LivePage() {
  return <Live />;
}
