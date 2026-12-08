"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import RequireOwner from "@/components/RequireOwner";
import { readAllMeyChessGames, type MeyChessGameRow } from "@/lib/chess-db";

function Stats() {
  const [games, setGames] = useState<MeyChessGameRow[] | null>(null);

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

  const finished = games.filter((g) => g.status === "finished");
  const won = finished.filter((g) => (g.result === "1-0") === (g.human_color === "w"));
  const lost = finished.filter((g) => g.result !== "1/2-1/2" && !won.includes(g));
  const drawn = finished.length - won.length - lost.length;
  const ongoing = games.filter((g) => g.status === "ongoing").length;
  const abandoned = games.filter((g) => g.status === "abandoned").length;
  const takebacks = games.reduce((sum, g) => sum + g.takebacks, 0);
  const avgPlies = finished.length
    ? Math.round(finished.reduce((s, g) => s + g.ply_count, 0) / finished.length)
    : 0;

  const levels = ["Beginner", "Casual", "Club", "Strong", "Max"];
  const perLevel = levels.map((level) => {
    const rows = finished.filter((g) => g.level === level);
    return {
      level,
      played: rows.length,
      won: rows.filter((g) => (g.result === "1-0") === (g.human_color === "w")).length,
    };
  });

  // Streak: consecutive finished wins, newest first.
  let streak = 0;
  for (const g of finished) {
    const w = (g.result === "1-0") === (g.human_color === "w");
    if (w) streak += 1;
    else break;
  }

  const cards = [
    { label: "Games played", value: String(finished.length) },
    { label: "Won / Lost / Drawn", value: `${won.length} / ${lost.length} / ${drawn}` },
    { label: "Win streak", value: `${streak}` },
    { label: "Average length", value: `${avgPlies} plies` },
    { label: "Takebacks", value: `${takebacks}` },
    { label: "In play / abandoned", value: `${ongoing} / ${abandoned}` },
  ];

  return (
    <section className="grid gap-4">
      <div>
        <p className="ch-kicker">Progress</p>
        <h1 className="ch-h1">
          The long <em>game.</em>
        </h1>
        <p className="ch-lede">Computed from the mirror — works offline.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {cards.map((card) => (
          <div key={card.label} className="ch-card shadow-ch p-4">
            <p className="ch-kicker mb-1">{card.label}</p>
            <p className="ch-move text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="ch-card p-4">
        <p className="ch-kicker mb-2">By level (finished games)</p>
        <ul className="grid gap-2">
          {perLevel.map((row) => (
            <li key={row.level} className="flex items-center gap-3 text-sm">
              <span className="ch-move w-20 font-semibold">{row.level}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-ch-ink/10">
                <span
                  className="block h-full rounded-full bg-ch-accent"
                  style={{ width: row.played ? `${(row.won / row.played) * 100}%` : "0%" }}
                />
              </span>
              <span className="ch-move w-16 text-right text-ch-ink/70">
                {row.played ? `${row.won}/${row.played}` : "—"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="ch-lede">
        Every appliance and phone game lands here as it plays — <Link href="/games" className="underline">the archive</Link> has the details.
      </p>
    </section>
  );
}

export default function StatsPage() {
  return (
    <RequireOwner>
      <Stats />
    </RequireOwner>
  );
}
