"use client";

import { useState } from "react";
import MeyGlyphCard from "../MeyGlyphCard";

const STEPS = ["Lock build", "Set wager", "Join cult"];

/**
 * MeyQuestStart — Void landing interactive. A mock quest card with a
 * three-seal checklist; the begin button arms once all seals lock.
 * Mock only — no navigation.
 */
export default function MeyQuestStart({ color }: { color: string }) {
  const [seals, setSeals] = useState<boolean[]>([false, false, false]);
  const locked = seals.filter(Boolean).length;
  const armed = locked === STEPS.length;
  return (
    <MeyGlyphCard color={color} label="Enquire to start a quest — preview">
      <p className="text-xs text-text">Will the Void take the next dungeon run?</p>
      <div className="mt-3 flex flex-col gap-2">
        {STEPS.map((s, i) => (
          <label key={s} className="meycult-press flex cursor-pointer items-center gap-3 text-xs text-text">
            <input
              type="checkbox"
              checked={seals[i]}
              onChange={() => setSeals((prev) => prev.map((v, j) => (j === i ? !v : v)))}
              className="h-4 w-4 accent-[#ffe600]"
            />
            {s}
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span
          className="text-[11px] uppercase tracking-[0.2em] text-text-muted"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {locked}/3 seals locked
        </span>
        <span
          className="px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em]"
          style={
            armed
              ? {
                  background: "#ffe600",
                  color: "#1a0b0b",
                  border: "2px solid #1a0b0b",
                  boxShadow: "3px 3px 0 #1a0b0b",
                }
              : {
                  background: "transparent",
                  color: "#666",
                  border: "2px solid #444",
                }
          }
          aria-disabled={!armed}
        >
          Begin the rite
        </span>
      </div>
    </MeyGlyphCard>
  );
}
