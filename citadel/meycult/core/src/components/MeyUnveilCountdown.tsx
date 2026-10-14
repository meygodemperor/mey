"use client";

import { useEffect, useState } from "react";
import { unveilPhase, type UnveilPhase } from "../unveil";
import MeyCultEye from "./MeyCultEye";
import MeyWordmark from "./MeyWordmark";
import MeyCountdown from "./MeyCountdown";
import MeyCultTablet from "./MeyCultTablet";

export interface MeyUnveilCountdownProps {
  /** Where the eye links. Default "/". */
  homeHref?: string;
  /** Where "enter" CTAs point. Default "/". */
  enterHref?: string;
}

function usePhase(): UnveilPhase {
  const [phase, setPhase] = useState<UnveilPhase>(() => unveilPhase());
  useEffect(() => {
    const id = setInterval(() => setPhase(unveilPhase()), 1000);
    const onVis = () => {
      if (!document.hidden) setPhase(unveilPhase());
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return phase;
}

/**
 * MeyUnveilCountdown — the full-page kiosk screen. Eye, wordmark, tablet,
 * timer, and the three phases (countdown / live / ended). Rendered by the
 * app without nav chrome; the eye links home.
 */
export default function MeyUnveilCountdown({
  homeHref = "/",
  enterHref = "/",
}: MeyUnveilCountdownProps) {
  const phase = usePhase();

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
      <MeyCultTablet>
        <a
          href={homeHref}
          aria-label="Back to the cult"
          className="flex justify-center"
        >
          <div className="w-[200px] sm:w-[260px]">
            <MeyCultEye fluid />
          </div>
        </a>

        <div className="mt-2 flex flex-col items-center leading-none">
          <span className="text-[64px] font-bold tracking-wider sm:text-[96px]">
            <MeyWordmark />
          </span>
          <span
            className="brand-cult mt-[-12px] text-[56px] sm:mt-[-19px] sm:text-[85px]"
            style={{ textShadow: "0 0 40px rgba(255,230,0,0.35)" }}
          >
            Unveil
          </span>
        </div>

        <div className="mt-10 w-full">
          {phase === "countdown" && <MeyCountdown />}
          {phase === "live" && (
            <div>
              <p className="ui-num text-5xl tracking-widest text-accent">LIVE NOW</p>
              <p className="mt-2 text-sm text-text-muted">
                The veil lifts — enter the cult.
              </p>
              <a
                className="mt-6 inline-block rounded-lg bg-accent px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-bg"
                href={enterHref}
              >
                Enter
              </a>
            </div>
          )}
          {phase === "ended" && (
            <div>
              <p className="ui-num text-5xl tracking-widest text-accent">UNVEILED</p>
              <p className="mt-2 text-sm text-text-muted">Enter the Cult.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a
                  className="rounded-lg bg-accent px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-bg"
                  href={enterHref}
                >
                  Enter the cult
                </a>
                <a
                  className="rounded-lg border border-line/40 px-6 py-2.5 text-sm uppercase tracking-wider text-text"
                  href={homeHref}
                >
                  Home
                </a>
              </div>
            </div>
          )}
        </div>
      </MeyCultTablet>
    </div>
  );
}
