"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";

export type BreathPhase = "idle" | "inhale" | "hold" | "exhale";

export interface PortalRingProps {
  size?: number;
  /** Whether the session is running — the ring surges; idle rests. */
  active?: boolean;
  phase?: BreathPhase;
  /** 0..1 progress within the current phase — drives the breathing scale. */
  progress?: number;
  /** Flip false→true to fire the awakening flare (session complete). */
  done?: boolean;
  /** The portal is the button: click to begin, click again to stop. */
  onToggle?: () => void;
  /** Center overlay content — phase word, time, etc. */
  children?: ReactNode;
  className?: string;
}

function easeInOut(x: number) {
  return x * x * (3 - 2 * x);
}

/**
 * The Bodhi portal — a pulsing ring of red, white and black whose gradient
 * flows around the rim like a turning door of sparks. Pure CSS: a hollowed
 * animated-gradient ring, a blurred glow bloom, counter-rotating arcs, and a
 * black void core. It breathes with the pacer phase, swells on hover, and
 * fires a flare when a session completes. Renders as a button — the portal
 * itself is the start/stop control.
 */
export function PortalRing({
  size = 320,
  active = false,
  phase = "idle",
  progress = 0,
  done = false,
  onToggle,
  children,
  className,
}: PortalRingProps) {
  const p = Math.max(0, Math.min(1, progress));
  let v: number;
  if (phase === "inhale") v = easeInOut(p);
  else if (phase === "exhale") v = 1 - easeInOut(p);
  else if (phase === "hold") v = 1;
  else v = 0.5;
  const breath = 0.8 + 0.2 * v;

  return (
    <button
      type="button"
      aria-label={active ? "Stop meditation" : "Begin meditation"}
      onClick={onToggle}
      className={cn("mg-portal", className)}
      style={{ width: size, height: size, "--breath": breath } as CSSProperties}
    >
      <span className="mg-portal-inner-wrap">
        <span className="mg-portal-glow" />
        <span className="mg-portal-rim-wrap">
          <span className="mg-portal-rim" />
        </span>
        <span className="mg-portal-arc" />
        <span className="mg-portal-inner" />
        <span className="mg-portal-void" />
        {active && (
          <span key={`shock-a-${phase}`} className="mg-portal-shock mg-portal-shock-a" />
        )}
        {active && (
          <span key={`shock-b-${phase}`} className="mg-portal-shock mg-portal-shock-b" />
        )}
        {done && <span key="flare" className="mg-portal-flare" />}
        <span className="mg-portal-center">{children}</span>
      </span>
    </button>
  );
}
