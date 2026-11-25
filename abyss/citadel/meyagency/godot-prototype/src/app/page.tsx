"use client";

import { useCallback, useState } from "react";
import { MeyEye } from "@meymatrix/ui";
import PrototypeShell from "@/components/PrototypeShell";
import AuthBar from "@/components/AuthBar";
import GameStage from "@/components/GameStage";
import CommandDeck from "@/components/CommandDeck";
import BridgeLog from "@/components/BridgeLog";
import LiveScores from "@/components/LiveScores";

/**
 * The showcase: the fire ambient, the live game, and every seam between
 * the app and the game made visible — commands, events, saved runs.
 */
export default function HomePage() {
  const [playerName, setPlayerName] = useState("");
  const onPlayer = useCallback((name: string) => setPlayerName(name), []);

  return (
    <PrototypeShell>
      <div className="gp-container flex flex-col gap-6 pt-10">
        <header className="flex flex-col items-center gap-4 text-center">
          <MeyEye element="fire" size={111} />
          <p className="gp-kicker">MeyAgency — Godot prototype</p>
          <h1 className="gp-h1">One world: the app and the game</h1>
          <p className="gp-lede">
            Ember Forge runs inside this page — same context, no iframe, no loading
            screen. Hammer embers, send commands from the deck, and watch every message
            cross the boundary in the log below.
          </p>
        </header>

        <AuthBar onPlayer={onPlayer} />
        <GameStage playerName={playerName} />

        <div className="grid gap-6 lg:grid-cols-2">
          <CommandDeck playerName={playerName} onPlayerName={setPlayerName} />
          <BridgeLog />
        </div>

        <LiveScores playerName={playerName} />
      </div>
    </PrototypeShell>
  );
}
