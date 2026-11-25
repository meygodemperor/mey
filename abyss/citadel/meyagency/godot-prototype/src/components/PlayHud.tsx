"use client";

import { useEffect, useState } from "react";
import { MeyTag } from "@meymatrix/ui";
import { subscribeBridge } from "@/lib/game-bridge";
import { saveScore } from "@/lib/scores";

/**
 * PlayHud — the in-game score readout for the fullscreen page.
 * Feeds off game->app `score` events; persists finished runs.
 */
export function PlayHud({ playerName }: { playerName: string }) {
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wave, setWave] = useState(1);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  useEffect(() => {
    return subscribeBridge((msg) => {
      if (msg.direction !== "in") return;
      if (msg.kind === "score") {
        const p = msg.payload as { score?: number; combo?: number };
        setScore(Number(p.score ?? 0));
        setCombo(Number(p.combo ?? 0));
      } else if (msg.kind === "wave_cleared") {
        setWave(Number((msg.payload as { wave?: number }).wave ?? 0) + 1);
      } else if (msg.kind === "game_over") {
        const p = msg.payload as { score?: number; wave?: number; total?: number };
        setWave(Number(p.wave ?? 1));
        void saveScore({
          score: Number(p.score ?? 0),
          wave: Number(p.wave ?? 1),
          total: Number(p.total ?? 0),
          playerName,
        }).then((res) => {
          setSavedNote(res.saved ? "Run saved." : (res.reason ?? null));
        });
      }
    });
  }, [playerName]);

  return (
    <div className="pointer-events-auto flex items-center gap-2">
      <MeyTag element="fire" variant="default">
        Live
      </MeyTag>
      <span className="rounded-md border border-gp-line bg-gp-ink/80 px-3 py-1 font-mono text-sm text-gp-gold backdrop-blur-sm">
        {score} pts · x{combo} · wave {wave}
      </span>
      {savedNote && <span className="text-xs text-gp-ash-dim">{savedNote}</span>}
    </div>
  );
}

export default PlayHud;
