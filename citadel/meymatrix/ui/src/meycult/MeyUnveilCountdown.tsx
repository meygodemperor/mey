"use client";

import { useEffect, useState } from "react";
import { unveilPhase, type UnveilPhase } from "./unveil";
import { MeyEye } from "../eye/MeyEye";
import { MeyTablet } from "../components/MeyTablet";
import { MeyCountdown } from "../components/MeyCountdown";
import { MeyWordmark } from "../wordmark/MeyWordmark";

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
 * timer, and the three phases (countdown / live / ended).
 */
export default function MeyUnveilCountdown({ homeHref = "/", enterHref = "/" }: MeyUnveilCountdownProps) {
  const phase = usePhase();

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
      <MeyTablet element="fire">
        <a href={homeHref} aria-label="Back to the cult" className="flex justify-center">
          <div className="w-[200px] sm:w-[260px]">
            <MeyEye element="fire" fluid />
          </div>
        </a>

        <div className="mt-2 flex flex-col items-center leading-none">
          <span className="text-[64px] font-bold tracking-wider sm:text-[96px]">
            <MeyWordmark element="fire" />
          </span>
          <span
            className="mt-2 inline-block -rotate-3 whitespace-nowrap px-6 py-2.5 text-2xl font-bold uppercase tracking-[0.15em] sm:px-5 sm:py-2 sm:text-[1.75rem]"
            style={{
              fontFamily: "var(--font-heading)",
              background: "#ffe600",
              color: "#1a0b0b",
              border: "2px solid #1a0b0b",
              boxShadow: "4px 4px 0 #1a0b0b",
            }}
          >
            Fortune from Prophecy
          </span>
        </div>

        <div className="mt-10 w-full">
          {phase === "countdown" && <MeyCountdown element="fire" />}
          {phase === "live" && (
            <div>
              <p className="ui-num text-5xl tracking-widest text-primary">LIVE NOW</p>
              <p className="mt-2 text-sm text-muted-foreground">The veil lifts — enter the cult.</p>
              <a
                className="mt-6 inline-block rounded-lg bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-primary-foreground"
                href={enterHref}
              >
                Enter
              </a>
            </div>
          )}
          {phase === "ended" && (
            <div>
              <p className="ui-num text-5xl tracking-widest text-primary">UNVEILED</p>
              <p className="mt-2 text-sm text-muted-foreground">Enter the Cult.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a
                  className="rounded-lg bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-primary-foreground"
                  href={enterHref}
                >
                  Enter the cult
                </a>
                <a
                  className="rounded-lg border border-border/40 px-6 py-2.5 text-sm uppercase tracking-wider text-foreground"
                  href={homeHref}
                >
                  Home
                </a>
              </div>
            </div>
          )}
        </div>
      </MeyTablet>
    </div>
  );
}
