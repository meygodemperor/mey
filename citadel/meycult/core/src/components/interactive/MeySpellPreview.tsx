"use client";

import { useState } from "react";
import MeyGlyphCard from "../MeyGlyphCard";

const RUNES = ["𓂀", "𓆣", "☥"];

/**
 * MeySpellPreview — Masonry landing interactive. A sealed summon card;
 * tap to reveal three rune glyphs and the mock summoned item. Tap again
 * to reseal. Mock only.
 */
export default function MeySpellPreview({ color }: { color: string }) {
  const [open, setOpen] = useState(false);
  return (
    <MeyGlyphCard color={color} label="Spell summon — preview">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="meycult-press flex w-full flex-col items-center gap-3 py-2 text-center"
      >
        {open ? (
          <>
            <span className="flex gap-4 text-4xl" style={{ color }}>
              {RUNES.map((r, i) => (
                <span
                  key={r}
                  className="meycult-rune-in"
                  style={{ animationDelay: `${i * 0.15}s` }}
                >
                  {r}
                </span>
              ))}
            </span>
            <span className="text-sm font-bold uppercase tracking-wider text-text">
              Ashen Blade — Relic
            </span>
            <span className="text-[11px] uppercase tracking-wider text-text-muted">
              Tap to seal it back
            </span>
          </>
        ) : (
          <>
            <span className="text-4xl text-text-muted">?</span>
            <span className="text-sm font-bold uppercase tracking-wider text-text">
              Tap to reveal the summoning
            </span>
          </>
        )}
      </button>
      <style>{`@keyframes meycult-rune-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        .meycult-rune-in { display: inline-block; animation: meycult-rune-in 0.4s ease both; }
        @media (prefers-reduced-motion: reduce) { .meycult-rune-in { animation: none; } }`}</style>
    </MeyGlyphCard>
  );
}
