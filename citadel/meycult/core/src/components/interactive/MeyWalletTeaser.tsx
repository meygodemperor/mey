"use client";

import { useState } from "react";
import MeyGlyphCard from "../MeyGlyphCard";

const MOCK_BALANCES = [
  { coin: "Fire", amt: "66.6" },
  { coin: "Earth", amt: "55.0" },
  { coin: "Water", amt: "33.3" },
  { coin: "Air", amt: "22.2" },
  { coin: "Abyss", amt: "11.1" },
  { coin: "Sky", amt: "7.7" },
];

/**
 * MeyWalletTeaser — Mandala landing interactive. A mock connect button
 * that swaps to a mini MeySolar balance preview. Mock only.
 */
export default function MeyWalletTeaser({ color }: { color: string }) {
  const [connected, setConnected] = useState(false);
  return (
    <MeyGlyphCard color={color} label="Wallet — preview">
      <div aria-live="polite">
        {connected ? (
          <div className="flex flex-col items-center gap-3 py-1">
            <div className="grid grid-cols-3 gap-2">
              {MOCK_BALANCES.map((b) => (
                <div
                  key={b.coin}
                  className="flex flex-col items-center rounded-lg border px-3 py-2"
                  style={{ borderColor: `${color}44`, background: "rgba(0,0,0,0.3)" }}
                >
                  <span
                    className="text-[10px] uppercase tracking-[0.2em] text-text-muted"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {b.coin}
                  </span>
                  <span className="text-sm text-text" style={{ fontFamily: "var(--font-mono)" }}>
                    {b.amt}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setConnected(false)}
              className="text-[11px] uppercase tracking-wider text-text-muted hover:text-text"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConnected(true)}
            className="meycult-press mx-auto block -rotate-1 px-6 py-2.5 text-sm font-bold uppercase tracking-[0.15em]"
            style={{
              background: "#ffe600",
              color: "#1a0b0b",
              border: "2px solid #1a0b0b",
              boxShadow: "4px 4px 0 #1a0b0b",
            }}
          >
            Enquire to connect wallet
          </button>
        )}
      </div>
    </MeyGlyphCard>
  );
}
