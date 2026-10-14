"use client";

import { useEffect, useRef, useState } from "react";
import MeyGlyphCard from "../MeyGlyphCard";

const MOCK_PROPHECIES = [
  { q: "Will the Void take the next quest?", pct: 66, vol: "12.4k" },
  { q: "Does the God open a fourth pack?", pct: 33, vol: "8.1k" },
  { q: "Will Fire hold above $4?", pct: 77, vol: "21.9k" },
];

/**
 * MeyProphecyPreview — Way landing interactive. Three mock prophecy rows
 * with probability bars. Bars fill when scrolled into view. Mock only.
 */
export default function MeyProphecyPreview({ color }: { color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <MeyGlyphCard color={color} label="Popular prophecies — preview">
      <div ref={ref} className="flex flex-col gap-3">
        {MOCK_PROPHECIES.map((p) => (
          <div
            key={p.q}
            className="rounded-lg border px-3 py-2 transition-colors"
            style={{ borderColor: `${color}33` }}
          >
            <p className="text-xs text-text">{p.q}</p>
            <div className="mt-2 flex items-center gap-2">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full"
                style={{ background: "rgba(255,255,255,0.08)" }}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-1000 ease-out"
                  style={{
                    width: shown ? `${p.pct}%` : "0%",
                    background: `linear-gradient(90deg, ${color}88, ${color})`,
                  }}
                />
              </div>
              <span
                className="text-[11px] text-text-muted"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {p.pct}% · {p.vol}
              </span>
            </div>
          </div>
        ))}
      </div>
    </MeyGlyphCard>
  );
}
