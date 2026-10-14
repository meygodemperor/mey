"use client";

import { useState } from "react";
import MeyGlyphCard from "../MeyGlyphCard";

const MOCK_TAROT = [
  { name: "The Eye", glyph: "𓂀", power: "Reveal one hidden odd." },
  { name: "The Flame", glyph: "🔥", power: "Double the next wager." },
  { name: "The Wheel", glyph: "☸", power: "Reroll one blessing." },
];

/**
 * MeyTarotPack — God landing interactive. A sealed free pack; tap to fan
 * three mock tarot cards. Tap again to shuffle back. Mock only.
 */
export default function MeyTarotPack({ color }: { color: string }) {
  const [open, setOpen] = useState(false);
  const tilt = ["-8deg", "0deg", "8deg"];
  return (
    <MeyGlyphCard color={color} label="Open a tarot pack — preview">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="meycult-press flex w-full flex-col items-center gap-3 py-1"
      >
        {open ? (
          <>
            <span className="flex items-stretch justify-center gap-2">
              {MOCK_TAROT.map((t, i) => (
                <span
                  key={t.name}
                  className="meycult-tarot-in flex w-20 flex-col items-center gap-1 rounded-lg border px-2 py-3"
                  style={{
                    borderColor: `${color}66`,
                    background: "rgba(0,0,0,0.4)",
                    transform: `rotate(${tilt[i]})`,
                    animationDelay: `${i * 0.12}s`,
                  }}
                >
                  <span className="text-2xl">{t.glyph}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text">
                    {t.name}
                  </span>
                  <span className="text-[10px] leading-snug text-text-muted">{t.power}</span>
                </span>
              ))}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-text-muted">
              Tap to shuffle back
            </span>
          </>
        ) : (
          <>
            <span
              className="px-6 py-3 text-sm font-bold uppercase tracking-[0.15em]"
              style={{
                background: "#ffe600",
                color: "#1a0b0b",
                border: "2px solid #1a0b0b",
                boxShadow: "4px 4px 0 #1a0b0b",
                fontFamily: "var(--font-logo)",
              }}
            >
              Mey<span style={{ fontFamily: "var(--font-god)" }}>GOD</span> — free summon
            </span>
            <span className="text-[11px] uppercase tracking-wider text-text-muted">
              Tap to open the pack
            </span>
          </>
        )}
      </button>
      <style>{`@keyframes meycult-tarot-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; } }
        .meycult-tarot-in { animation: meycult-tarot-in 0.35s ease both; }
        @media (prefers-reduced-motion: reduce) { .meycult-tarot-in { animation: none; } }`}</style>
    </MeyGlyphCard>
  );
}
