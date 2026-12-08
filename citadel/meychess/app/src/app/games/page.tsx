"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { readAllMeyChessGames, type MeyChessGameRow } from "@/lib/chess-db";

type Filter = "all" | "finished" | "abandoned";

function badgeFor(game: MeyChessGameRow): { label: string; className: string } {
  if (game.status === "ongoing") return { label: "Live", className: "bg-ch-accent text-white" };
  if (game.status === "abandoned") return { label: "Abandoned", className: "bg-ch-panel-hi text-ch-text" };
  if (game.result === "1/2-1/2") return { label: "Draw", className: "bg-ch-warn text-ch-ink" };
  const humanWon = (game.result === "1-0") === (game.human_color === "w");
  return humanWon
    ? { label: "Won", className: "bg-ch-good text-ch-ink" }
    : { label: "Lost", className: "bg-ch-bad text-white" };
}

function day(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Games() {
  const [games, setGames] = useState<MeyChessGameRow[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const refresh = useCallback(() => {
    void readAllMeyChessGames().then((rows) =>
      setGames(rows.sort((a, b) => (a.started_at < b.started_at ? 1 : -1))),
    );
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("mey-sync", refresh);
    return () => window.removeEventListener("mey-sync", refresh);
  }, [refresh]);

  if (!games) return <p className="ch-lede px-1 py-10">One moment…</p>;

  const shown = games.filter((g) =>
    filter === "all" ? true : filter === "finished" ? g.status === "finished" : g.status === "abandoned",
  );

  return (
    <section className="grid gap-4">
      <div>
        <p className="ch-kicker">The archive</p>
        <h1 className="ch-h1">
          Every <em>game.</em>
        </h1>
        <p className="ch-lede">
          {games.length} game{games.length === 1 ? "" : "s"} on record — appliance and phone together.
        </p>
      </div>

      <div className="flex gap-2">
        {(["all", "finished", "abandoned"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded px-3 py-1.5 text-sm font-medium capitalize ${
              filter === f ? "bg-ch-accent text-white" : "bg-ch-panel-hi text-ch-text/80"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="ch-lede">Nothing here yet.</p>}
      <ul className="grid gap-3">
        {shown.map((game) => {
          const badge = badgeFor(game);
          return (
            <li key={game.id}>
              <Link
                href={`/games/${game.id}`}
                className="ch-card flex items-center gap-3 p-3 transition-transform active:translate-x-[2px] active:translate-y-[2px]"
              >
                <span className={`rounded px-2 py-0.5 text-[0.68rem] font-bold ${badge.className}`}>{badge.label}</span>
                <span className="ch-move text-sm font-semibold">
                  {game.level} · {game.human_color === "w" ? "White" : "Black"}
                </span>
                <span className="ml-auto text-right text-[0.68rem] leading-tight text-ch-dim">
                  {game.device === "chesspi" ? "appliance" : "phone"}
                  <br />
                  {day(game.started_at)} · {game.ply_count} plies
                </span>
                <span aria-hidden className="ml-auto text-ch-dim">
                  <ChevronRight size={16} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function GamesPage() {
  return <Games />;
}
