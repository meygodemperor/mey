"use client";

import { useState } from "react";
import { MEY_CULTS } from "../../cults";
import { getCultLore } from "../../lore";
import MeyGlyphCard from "../MeyGlyphCard";

/**
 * MeyLoreWheel — Cross landing interactive. Seven cult glyph buttons;
 * selecting one shows its creed. Real lore, local state only.
 */
export default function MeyLoreWheel({ color }: { color: string }) {
  const [selected, setSelected] = useState("cross");
  const cult = MEY_CULTS.find((c) => c.id === selected) ?? MEY_CULTS[4];
  const lore = getCultLore(cult.id);
  const glyph = (name: string) => (name === "MeyGod" ? "GOD" : name.slice(3, 4));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose a cult">
        {MEY_CULTS.map((c) => {
          const active = c.id === selected;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelected(c.id)}
              aria-pressed={active}
              title={c.name}
              className="meycult-press flex h-10 w-10 items-center justify-center rounded-full border text-xs font-bold"
              style={{
                borderColor: active ? c.color : `${c.color}44`,
                color: active ? "#1a0b0b" : c.color,
                background: active ? c.color : "rgba(0,0,0,0.35)",
                boxShadow: active ? `0 0 16px ${c.color}` : "none",
                fontFamily: "var(--font-mono)",
              }}
            >
              {glyph(c.name)}
            </button>
          );
        })}
      </div>
      <MeyGlyphCard color={color} label={`${cult.name} — creed`}>
        <p key={cult.id} className="meycult-creed-in text-sm italic leading-relaxed text-text">
          {lore.creed}
        </p>
      </MeyGlyphCard>
      <style>{`@keyframes meycult-creed-in { from { opacity: 0; } to { opacity: 1; } }
        .meycult-creed-in { animation: meycult-creed-in 0.4s ease; }
        @media (prefers-reduced-motion: reduce) { .meycult-creed-in { animation: none; } }`}</style>
    </div>
  );
}
