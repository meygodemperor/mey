"use client";

import { useEffect, useRef, useState } from "react";
import { MeyButton, MeyShell } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { useEngineBoot } from "@/lib/use-engine-boot";
import CommandDeck from "@/components/CommandDeck";
import PlayHud from "@/components/PlayHud";

/**
 * /play — the game at full window size with the kit as overlay.
 * The canvas owns the viewport; everything else floats above it.
 * Overlay root ignores pointers so gameplay clicks fall through —
 * only the controls themselves capture them.
 */
export default function PlayPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [deckOpen, setDeckOpen] = useState(false);
  const nameRef = useRef(playerName);
  nameRef.current = playerName;
  const { status, note } = useEngineBoot(canvasRef, () => nameRef.current, { adaptive: true });
  const missing = status === "missing" ? (note ?? "The game could not start.") : null;

  useEffect(() => {
    void getBrowserClient()
      .auth.getUser()
      .then(({ data }) => {
        if (data.user?.email) setPlayerName(data.user.email.split("@")[0]);
      })
      .catch(() => undefined);
  }, []);

  return (
    <MeyShell element="fire">
      <div className="fixed inset-0 bg-gp-ink">
        <canvas id="ember-forge-play-canvas" ref={canvasRef} className="absolute inset-0 h-full w-full" />
        {missing && (
          <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
            <p className="gp-lede max-w-md">
              {missing} Run <code className="text-gp-gold">scripts/export-web.sh</code> to
              bake the Godot export.
            </p>
          </div>
        )}

        {/* Overlay — transparent to gameplay clicks except on controls. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="pointer-events-auto flex items-center gap-2">
              <MeyButton element="fire" variant="outline" size="sm" href="/">
                Showcase
              </MeyButton>
              <PlayHud playerName={playerName} />
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              <MeyButton element="fire" variant="outline" size="sm" onClick={() => setDeckOpen((o) => !o)}>
                {deckOpen ? "Hide controls" : "Controls"}
              </MeyButton>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3">
            <p className="max-w-md pl-12 text-sm text-gp-ash-dim drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              Hammer the rising embers — ten escapes cools the forge.
            </p>
            {deckOpen && (
              <div className="pointer-events-auto w-full max-w-xs">
                <CommandDeck playerName={playerName} onPlayerName={setPlayerName} />
              </div>
            )}
          </div>
        </div>
      </div>
    </MeyShell>
  );
}
