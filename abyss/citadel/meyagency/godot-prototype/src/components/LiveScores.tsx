"use client";

import { useEffect, useRef, useState } from "react";
import { MeyTag } from "@meymatrix/ui";
import { subscribeBridge } from "@/lib/game-bridge";
import {
  fetchRecentScores,
  saveScore,
  subscribeScores,
  type ScoreRow,
} from "@/lib/scores";

interface LocalRun {
  name: string;
  score: number;
  wave: number;
  total: number;
}

/**
 * LiveScores — game->app->Supabase, end to end.
 * `game_over` persists the run for the signed-in user; the realtime feed
 * keeps the board live across every player with the page open.
 */
export function LiveScores({ playerName }: { playerName: string }) {
  const [runs, setRuns] = useState<ScoreRow[]>([]);
  const [current, setCurrent] = useState<LocalRun | null>(null);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const nameRef = useRef(playerName);
  nameRef.current = playerName;

  useEffect(() => {
    let alive = true;
    fetchRecentScores()
      .then((rows) => {
        if (alive) setRuns(rows);
      })
      .catch(() => undefined);
    const offTape = subscribeBridge((msg) => {
      if (msg.direction !== "in") return;
      if (msg.kind === "score") {
        const p = msg.payload as { score?: number; combo?: number; total?: number };
        setCurrent({
          name: nameRef.current || "a nameless smith",
          score: Number(p.score ?? 0),
          wave: 0,
          total: Number(p.total ?? 0),
        });
      } else if (msg.kind === "game_over") {
        const p = msg.payload as { score?: number; wave?: number; total?: number };
        const run: LocalRun = {
          name: nameRef.current || "a nameless smith",
          score: Number(p.score ?? 0),
          wave: Number(p.wave ?? 0),
          total: Number(p.total ?? 0),
        };
        setCurrent(run);
        void saveScore({
          score: run.score,
          wave: run.wave,
          total: run.total,
          playerName: run.name,
        }).then((res) => {
          setSaveNote(res.saved ? "Run saved to your account." : (res.reason ?? null));
        });
      }
    });
    const offLive = subscribeScores((row) => {
      setRuns((prev) => [row, ...prev].slice(0, 11));
    });
    return () => {
      alive = false;
      offTape();
      offLive();
    };
  }, []);

  return (
    <section aria-label="Live scores" className="gp-panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="gp-h2">Live scores</h2>
        <MeyTag element="fire" variant="outline">
          meyagency_godotprototype_scores
        </MeyTag>
      </div>

      {current && (
        <p className="mt-2 text-sm text-gp-ash">
          Forging now: <strong className="text-gp-gold">{current.name}</strong> —{" "}
          {current.score} pts
          {current.total > 0 && ` · ${current.total} embers hammered`}
        </p>
      )}
      {saveNote && <p className="mt-1 text-sm text-gp-ash-dim">{saveNote}</p>}

      {runs.length === 0 ? (
        <p className="mt-3 text-sm text-gp-ash-dim">
          No finished runs yet. End a run (let ten embers escape) and it lands here —
          for everyone watching, live.
        </p>
      ) : (
        <ol className="mt-3 grid gap-1.5">
          {runs.map((row, i) => (
            <li
              key={`${row.created_at}-${i}`}
              className="flex items-baseline justify-between gap-3 rounded border border-gp-line px-3 py-1.5 text-sm"
            >
              <span className="min-w-0 flex-1 truncate text-gp-ash">
                <strong className="text-gp-gold">{row.player_name || "a nameless smith"}</strong>{" "}
                — {row.score} pts · wave {row.wave}
              </span>
              <span className="shrink-0 text-xs text-gp-ash-faint">
                {new Date(row.created_at).toLocaleTimeString()}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default LiveScores;
