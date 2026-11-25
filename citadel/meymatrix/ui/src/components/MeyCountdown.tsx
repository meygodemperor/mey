"use client";

/**
 * MeyCountdown — ticking DD:HH:MM:SS to UNVEIL_AT.
 * SSR-safe (skeleton until mount, no hydration mismatch), screen-reader
 * friendly (role=timer stays silent; separate polite status per minute).
 * Ported from the abyss obelisk CultCountdown, renamed to the `Mey` law.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { MeyElement } from "../elements";
import { cn } from "../cn";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import {
  UNVEIL_AT,
  angelRuns,
  diffParts,
  pad2,
  unveilDayLabel,
  type CountdownParts,
} from "../meycult/unveil";
import "./countdown.css";

export interface MeyCountdownProps {
  /** Element whose countdown voice to render. Falls back to MeyProvider. */
  element?: MeyElement;
  target?: number | Date;
  /** Announced target, e.g. "MeyCult Unveil". */
  label?: string;
  className?: string;
  style?: CSSProperties;
  doneLabel?: string;
}

export interface MeyCountdownImplProps extends MeyCountdownProps {
  element: MeyElement;
}

export function MeyCountdown(props: MeyCountdownProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyCountdown");
  const Impl = resolveMeyComponent<MeyCountdownImplProps>(element, "MeyCountdown", MeyCountdownFallback);
  return <Impl {...props} element={element} />;
}

function MeyCountdownFallback({
  element,
  target,
  label = "the Unveil",
  className,
  style,
  doneLabel = "THE VEIL LIFTS",
}: MeyCountdownImplProps) {
  const theme = useMeyElementTheme(element);
  const rootStyle: CSSProperties = { ...theme.vars, ...style };
  const resolved = (target instanceof Date ? target.getTime() : target) ?? UNVEIL_AT;
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    setParts(diffParts(resolved));
    const id = setInterval(() => setParts(diffParts(resolved)), 1000);
    const onVis = () => {
      if (!document.hidden) setParts(diffParts(resolved));
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [resolved]);

  const [srMinute, setSrMinute] = useState("");
  const day = parts?.days ?? -1;
  const hour = parts?.hours ?? -1;
  const minute = parts?.minutes ?? -1;
  useEffect(() => {
    if (!parts || parts.done) return;
    setSrMinute(
      `${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes until the Unveil`,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, hour, minute]);

  // Tier holds: landing in an angel tier freezes that exact display, then
  // the real countdown resumes — pair 2s, trio 10s, full-house 60s.
  // NOTE: hooks live above the early returns — hook order must never change.
  const HOLD_MS: Record<number, number> = { 2: 2000, 3: 10000, 4: 60000 };
  const [frozen, setFrozen] = useState<string[] | null>(null);
  const [frozenMask, setFrozenMask] = useState<boolean[] | null>(null);
  const freezing = useRef(false);
  const cooldownTier = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );
  const startHold = (tier: number, disp: string[], mask: boolean[]) => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    freezing.current = true;
    setFrozen(disp);
    setFrozenMask(mask);
    holdTimer.current = setTimeout(() => {
      freezing.current = false;
      cooldownTier.current = tier;
      setFrozen(null);
      setFrozenMask(null);
      holdTimer.current = null;
    }, HOLD_MS[tier]);
  };
  useEffect(() => {
    if (!parts || parts.done) return;
    const vals = [parts.days, parts.hours, parts.minutes, parts.seconds];
    const disp = vals.map(pad2);
    const mask = angelRuns(vals);
    const liveTier = mask.filter(Boolean).length;
    const liveEqual = disp.every((d) => d === disp[0]);
    const holdable = liveTier >= 2 && (liveTier <= 3 || liveEqual);
    if (liveTier < cooldownTier.current) cooldownTier.current = 0;
    if (freezing.current) {
      const heldTier = (frozenMask ?? mask).filter(Boolean).length;
      if (liveTier > heldTier && holdable) startHold(liveTier, disp, mask);
      return;
    }
    if (holdable && liveTier > cooldownTier.current) startHold(liveTier, disp, mask);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parts]);

  if (!parts) {
    return (
      <div
        aria-hidden="true"
        className={cn("animate-pulse", className)}
        style={rootStyle}
        data-mey-countdown
        data-element={element}
      >
        <div
          className="text-5xl tracking-widest"
          style={{
            fontFamily: "var(--font-heading, var(--font-cult, system-ui))",
            color: "color-mix(in srgb, var(--color-accent) 40%, transparent)",
          }}
        >
          00:00:00:00
        </div>
      </div>
    );
  }

  if (parts.done) {
    return (
      <div
        role="alert"
        className={cn("text-center", className)}
        style={rootStyle}
        data-mey-countdown
        data-element={element}
      >
        <p
          className="text-5xl tracking-widest"
          style={{
            fontFamily: "var(--font-heading, var(--font-cult, system-ui))",
            color: "var(--color-accent)",
          }}
        >
          {doneLabel}
        </p>
      </div>
    );
  }

  const shown: string[] = frozen ?? [
    pad2(parts.days),
    pad2(parts.hours),
    pad2(parts.minutes),
    pad2(parts.seconds),
  ];
  const angels: boolean[] =
    frozenMask ?? angelRuns([parts.days, parts.hours, parts.minutes, parts.seconds]);
  const cells: Array<[string, string]> = [
    [shown[0], "days"],
    [shown[1], "hrs"],
    [shown[2], "min"],
    [shown[3], "sec"],
  ];
  // Angel numbers glow in the element accent; everything else uses theme ink.
  const tier = angels.filter(Boolean).length;
  const glow = (alpha: number) => `color-mix(in srgb, var(--color-accent) ${alpha}%, transparent)`;
  const GLOW_PAIR = `0 0 24px ${glow(45)}`;
  const GLOW_TRIO = `0 0 24px ${glow(60)}, 0 0 64px ${glow(35)}, 0 0 120px ${glow(20)}`;
  const GLOW_FULL = `0 0 32px ${glow(80)}, 0 0 90px ${glow(45)}, 0 0 160px ${glow(25)}`;
  const tierGlow = tier >= 4 ? GLOW_FULL : tier === 3 ? GLOW_TRIO : GLOW_PAIR;
  const font = "var(--font-heading, var(--font-cult, system-ui))";
  const digitStyle = (angelic: boolean): CSSProperties =>
    angelic
      ? {
          fontFamily: font,
          color: "var(--color-accent)",
          textShadow: tierGlow,
        }
      : { fontFamily: font, color: "var(--foreground, #ffffff)" };
  const sepLinked = (i: number): boolean =>
    angels[i] && angels[i + 1] && cells[i][0] === cells[i + 1][0];
  const sepStyle = (linked: boolean): CSSProperties =>
    linked
      ? {
          fontFamily: font,
          color: "var(--color-accent)",
          textShadow: tierGlow,
        }
      : { fontFamily: font };

  return (
    <div
      className={cn("text-center", className)}
      style={rootStyle}
      data-mey-countdown
      data-element={element}
    >
      <div
        role="timer"
        aria-label={`Time until ${label}, ${unveilDayLabel(resolved)}`}
        aria-live="off"
        aria-atomic="true"
        className={
          tier >= 3
            ? "meycountdown-bob flex items-start justify-center gap-2 sm:gap-4"
            : "flex items-start justify-center gap-2 sm:gap-4"
        }
      >
        {cells.map(([v, l], i) => (
          <div key={l} className="flex items-start gap-2 sm:gap-4">
            <div>
              <div
                aria-hidden="true"
                className="text-5xl font-bold tracking-wider sm:text-7xl"
                style={digitStyle(angels[i])}
              >
                {v}
              </div>
              <div aria-hidden="true" className="ui-label mt-1 text-text-muted">
                {l}
              </div>
            </div>
            {i < cells.length - 1 && (
              <div
                aria-hidden="true"
                className="text-5xl sm:text-7xl"
                style={{
                  ...sepStyle(sepLinked(i)),
                  color: sepLinked(i)
                    ? "var(--color-accent)"
                    : "color-mix(in srgb, var(--color-accent) 40%, transparent)",
                }}
              >
                :
              </div>
            )}
          </div>
        ))}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {srMinute}
      </span>
    </div>
  );
}

export default MeyCountdown;
