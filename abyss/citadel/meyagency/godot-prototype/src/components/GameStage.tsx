"use client";

import { useRef } from "react";
import { MeyButton, MeyTag } from "@meymatrix/ui";
import { isGameAttached, sendGameCommand } from "@/lib/game-bridge";
import { useEngineBoot } from "@/lib/use-engine-boot";

const STATUS_LABEL = {
  booting: "Lighting the forge…",
  playing: "Live",
  missing: "No game build",
} as const;

/**
 * GameStage — owns the canvas the Godot engine renders into.
 * The engine boots itself on mount and reboots on stage resizes (see
 * useEngineBoot); the fire ambient shows through until `ready`, then the
 * canvas fades in over it. No clicks, no loading screen.
 */
export function GameStage({ playerName }: { playerName: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nameRef = useRef(playerName);
  nameRef.current = playerName;
  const { status, note } = useEngineBoot(canvasRef, () => nameRef.current);

  const live = status === "playing";

  return (
    <section aria-label="Ember Forge game" className="gp-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gp-line px-5 py-3">
        <div className="flex items-center gap-3">
          <MeyTag element="fire" variant={live ? "default" : "outline"}>
            {STATUS_LABEL[status]}
          </MeyTag>
          <span className="text-sm text-gp-ash-dim">
            Ember Forge — hammer the rising embers, ten escapes cools the forge.
          </span>
        </div>
        {live && (
          <MeyButton
            element="fire"
            size="sm"
            onClick={() => {
              if (isGameAttached()) sendGameCommand("reset", {});
            }}
          >
            Forge again
          </MeyButton>
        )}
      </div>
      <div
        className="relative min-h-[420px] w-full bg-gp-ink"
        style={{ height: "min(72vh, 720px)" }}
      >
        <canvas
          id="ember-forge-canvas"
          ref={canvasRef}
          className="absolute inset-0 h-full w-full transition-opacity duration-700"
          style={{ opacity: live ? 1 : 0 }}
        />
        {!live && status !== "missing" && (
          <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
            <p className="gp-lede max-w-md">
              The forge is warming — the game fades in over this fire the moment the
              engine is ready. No clicks, no loading screen.
            </p>
          </div>
        )}
        {status === "missing" && (
          <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
            <p className="gp-lede max-w-md">
              {note ?? "Game build not found."} Run{" "}
              <code className="text-gp-gold">scripts/export-web.sh</code> to bake the Godot
              export into <code className="text-gp-gold">public/game/build/</code>.
            </p>
          </div>
        )}
      </div>
      {note && status !== "missing" && (
        <p role="status" className="border-t border-gp-line px-5 py-2 text-sm text-gp-ember">
          Engine: {note}
        </p>
      )}
    </section>
  );
}

export default GameStage;
