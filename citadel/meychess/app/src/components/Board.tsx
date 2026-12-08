"use client";

import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";

/** cburnett file letter per chess.js piece type (same art as the appliance). */
const KIND: Record<string, string> = { k: "K", q: "Q", r: "R", b: "B", n: "N", p: "P" };

/**
 * The board — sun squares (white/orange, exactly the appliance palette),
 * cburnett art (GPLv2+, see public/pieces/CREDIT.md).
 *
 * Read-only when `onMove` is absent (live view, analysis replay); tap-tap
 * move entry for play: pick your piece, then its destination — illegal taps
 * are unrepresentable because chess.js owns the rules.
 */
export default function Board({
  fen,
  onMove,
  sideToMove = "w",
  highlight = null,
}: {
  fen: string;
  onMove?: (from: string, to: string) => void;
  sideToMove?: "w" | "b";
  highlight?: { from: string; to: string } | null;
}) {
  const chess = useMemo(() => new Chess(fen), [fen]);
  const [sel, setSel] = useState<string | null>(null);
  const rows = chess.board();

  const targets = useMemo(() => {
    if (!sel) return new Set<string>();
    try {
      return new Set(
        chess.moves({ square: sel as Square, verbose: true }).map((m) => m.to),
      );
    } catch {
      return new Set<string>();
    }
  }, [chess, sel]);

  function tap(sq: string) {
    if (!onMove) return;
    const piece = chess.get(sq as Square);
    if (sel) {
      if (targets.has(sq)) {
        onMove(sel, sq);
        setSel(null);
        return;
      }
      setSel(piece && piece.color === sideToMove ? sq : null);
      return;
    }
    if (piece && piece.color === sideToMove) setSel(sq);
  }

  return (
    <div
      className="grid aspect-square w-full select-none grid-cols-8 overflow-hidden rounded border-2 border-ch-ink shadow-ch"
      role="grid"
      aria-label="Chess board"
    >
      {rows.flatMap((row, r) =>
        row.map((cell, c) => {
          const sq = cell?.square ?? (`${"abcdefgh"[c]}${8 - r}` as string);
          const light = (r + c) % 2 === 0;
          const isSel = sel === sq;
          const isTarget = targets.has(sq);
          const isHi = highlight?.from === sq || highlight?.to === sq;
          return (
            <button
              key={sq}
              type="button"
              onClick={() => tap(sq)}
              aria-label={isTarget ? `${sq} — move here` : sq}
              className={`relative flex items-center justify-center ${onMove ? "cursor-pointer" : "cursor-default"}`}
              style={{ background: light ? "var(--color-ch-sq-light)" : "var(--color-ch-sq-dark)" }}
            >
              {isHi && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{ boxShadow: "inset 0 0 0 3px var(--color-ch-warn)" }}
                />
              )}
              {isSel && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{ boxShadow: "inset 0 0 0 3px var(--color-ch-accent)" }}
                />
              )}
              {isTarget && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute h-3.5 w-3.5 rounded-full bg-ch-ink/35"
                />
              )}
              {cell && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 grid place-items-center"
                >
                  {/* The medallion — the appliance's own device for keeping
                      pieces legible on the orange squares. */}
                  <span
                    className="block h-[84%] w-[84%] rounded-full bg-white"
                    style={{ boxShadow: "0 2px 5px rgba(26, 11, 11, 0.3)" }}
                  />
                </span>
              )}
              {cell && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/pieces/${cell.color === "w" ? "w" : "b"}${KIND[cell.type]}.svg`}
                  alt=""
                  draggable={false}
                  className="relative h-[62%] w-[62%] object-contain"
                />
              )}
              {c === 0 && (
                <span
                  className={`absolute left-0.5 top-0.5 text-[0.5rem] leading-none ${light ? "text-ch-ink/50" : "text-white/70"}`}
                >
                  {8 - r}
                </span>
              )}
              {r === 7 && (
                <span
                  className={`absolute bottom-0 right-0.5 text-[0.5rem] leading-none ${light ? "text-ch-ink/50" : "text-white/70"}`}
                >
                  {"abcdefgh"[c]}
                </span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}
