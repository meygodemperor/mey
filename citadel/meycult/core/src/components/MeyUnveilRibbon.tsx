"use client";

import { useEffect, useState } from "react";
import { unveilPhase, unveilDayLabel, type UnveilPhase } from "../unveil";

/**
 * MeyUnveilRibbon — one slim line under the hero CTA. Phase-aware:
 * countdown shows the date, live announces opening, ended retires.
 * The rite is always called the Unveil, never a countdown.
 */
export default function MeyUnveilRibbon() {
  const [phase, setPhase] = useState<UnveilPhase>("countdown");
  useEffect(() => {
    setPhase(unveilPhase());
    const t = setInterval(() => setPhase(unveilPhase()), 60_000);
    return () => clearInterval(t);
  }, []);

  if (phase === "ended") return null;
  return (
    <p className="text-xs tracking-wide text-text-muted">
      {phase === "live" ? (
        <>
          The <span className="brand-cult font-bold">Unveil</span> is open —{" "}
          <a href="/bazaar/unveil" className="underline hover:text-text">
            enter it
          </a>
          .
        </>
      ) : (
        <>
          The <span className="brand-cult font-bold">Unveil</span> lifts{" "}
          {unveilDayLabel()} —{" "}
          <a href="/bazaar/unveil" className="underline hover:text-text">
            stand ready
          </a>
          .
        </>
      )}
    </p>
  );
}
