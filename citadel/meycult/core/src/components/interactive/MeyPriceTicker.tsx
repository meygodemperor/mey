"use client";

import MeyCryptoName from "../MeyCryptoName";

const MOCK_PRICES: { coin: string; price: string; change: string; up: boolean }[] = [
  { coin: "MeyFire", price: "$4.20", change: "+6.6%", up: true },
  { coin: "MeyEarth", price: "$2.77", change: "+1.1%", up: true },
  { coin: "MeyWater", price: "$1.93", change: "-0.8%", up: false },
  { coin: "MeyAir", price: "$3.33", change: "+3.3%", up: true },
  { coin: "MeyAbyss", price: "$0.66", change: "-6.6%", up: false },
  { coin: "MeySky", price: "$5.55", change: "+0.5%", up: true },
  { coin: "MeySun", price: "$7.77", change: "+7.7%", up: true },
];

/**
 * MeyPriceTicker — Illuminati landing interactive. A scrolling marquee of
 * mock coin-price chips in USDT. Pure preview: static data, CSS scroll,
 * pauses on hover/focus, still when reduced motion is preferred.
 */
export default function MeyPriceTicker({ color }: { color: string }) {
  const row = (ariaHidden: boolean) => (
    <div className="flex shrink-0 gap-2 pr-2" aria-hidden={ariaHidden}>
      {MOCK_PRICES.map((p) => (
        <span
          key={p.coin}
          className="flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px]"
          style={{ borderColor: `${color}55`, background: "rgba(0,0,0,0.35)" }}
        >
          <MeyCryptoName crypto={p.coin} color={color} />
          <span className="text-text" style={{ fontFamily: "var(--font-mono)" }}>
            {p.price}
          </span>
          <span style={{ color: p.up ? "#7CFC00" : "#ff5555" }}>
            {p.up ? "▲" : "▼"} {p.change}
          </span>
        </span>
      ))}
    </div>
  );
  return (
    <div
      className="meycult-ticker -rotate-1 px-2 py-2"
      style={{
        background: "#ffe600",
        border: "2px solid #1a0b0b",
        boxShadow: "4px 4px 0 #1a0b0b",
      }}
      aria-label="Mock coin prices in USDT"
    >
      <div className="flex overflow-hidden">
        <div className="meycult-ticker-track flex">
          {row(false)}
          {row(true)}
        </div>
      </div>
      <style>{`@keyframes meycult-ticker-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .meycult-ticker-track { animation: meycult-ticker-scroll 33s linear infinite; }
        .meycult-ticker:hover .meycult-ticker-track, .meycult-ticker:focus-within .meycult-ticker-track { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .meycult-ticker-track { animation: none; } }`}</style>
    </div>
  );
}
