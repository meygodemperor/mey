"use client";

import { useState } from "react";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { sendGameCommand } from "@/lib/game-bridge";

const TINTS = [
  { label: "Gold", hex: "#ffe600" },
  { label: "Ember", hex: "#ff6b1a" },
  { label: "Blood", hex: "#ff2a1a" },
  { label: "Ghost", hex: "#9ad6ff" },
];

const DIFFICULTY = [1, 2, 3, 4, 5] as const;

/**
 * CommandDeck — app->game controls. Every button is a typed bridge
 * command; watch it land in the BridgeLog and change the live game.
 */
export function CommandDeck({
  playerName,
  onPlayerName,
}: {
  playerName: string;
  onPlayerName: (name: string) => void;
}) {
  const [level, setLevel] = useState(2);
  const [paused, setPaused] = useState(false);
  const [tint, setTint] = useState(TINTS[0].hex);

  function introduce(name: string) {
    onPlayerName(name);
    sendGameCommand("hello", { playerName: name || "a nameless smith" });
  }

  function setDifficulty(next: number) {
    setLevel(next);
    sendGameCommand("set_difficulty", { level: next });
  }

  function applyTint(hex: string) {
    setTint(hex);
    sendGameCommand("set_tint", { hex });
  }

  function togglePause() {
    const next = !paused;
    setPaused(next);
    sendGameCommand("pause", { paused: next });
  }

  return (
    <section aria-label="Command deck" className="gp-panel flex h-full flex-col gap-5 p-5">
      <h2 className="gp-h2">Command deck</h2>

      <div className="grid gap-1.5">
        <MeyLabel element="fire" htmlFor="gp-name">
          Who is forging?
        </MeyLabel>
        <div className="flex gap-2">
          <MeyInput
            element="fire"
            id="gp-name"
            value={playerName}
            onChange={(e) => onPlayerName(e.target.value)}
            onBlur={(e) => introduce(e.target.value)}
            placeholder="a nameless smith"
            className="min-w-0 flex-1"
          />
          <MeyButton element="fire" variant="outline" size="sm" onClick={() => introduce(playerName)}>
            Introduce
          </MeyButton>
        </div>
      </div>

      <div className="grid gap-1.5">
        <span className="text-sm font-semibold tracking-wide text-gp-ash uppercase">Difficulty</span>
        <div className="flex gap-2" role="group" aria-label="Difficulty">
          {DIFFICULTY.map((d) => (
            <MeyButton
              key={d}
              element="fire"
              variant={d === level ? "default" : "outline"}
              size="sm"
              onClick={() => setDifficulty(d)}
            >
              {d}
            </MeyButton>
          ))}
        </div>
      </div>

      <div className="grid gap-1.5">
        <span className="text-sm font-semibold tracking-wide text-gp-ash uppercase">Forge tint</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Forge tint">
          {TINTS.map((t) => (
            <MeyButton
              key={t.hex}
              element="fire"
              variant={t.hex === tint ? "default" : "outline"}
              size="sm"
              onClick={() => applyTint(t.hex)}
            >
              <span
                aria-hidden
                className="mr-1.5 inline-block h-3 w-3 rounded-full"
                style={{ background: t.hex }}
              />
              {t.label}
            </MeyButton>
          ))}
        </div>
      </div>

      <div className="mt-auto flex flex-wrap gap-2">
        <MeyButton element="fire" onClick={() => sendGameCommand("send_wave", {})}>
          Send wave
        </MeyButton>
        <MeyButton element="fire" variant="outline" onClick={togglePause}>
          {paused ? "Resume" : "Pause"}
        </MeyButton>
        <MeyButton
          element="fire"
          variant="outline"
          onClick={() => {
            setPaused(false);
            sendGameCommand("reset", {});
          }}
        >
          Reset
        </MeyButton>
      </div>
    </section>
  );
}

export default CommandDeck;
