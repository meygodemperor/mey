import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  angelRuns,
  dayLabel,
  diffParts,
  pad2,
  type CountdownParts,
} from "./countdown-math";
import "./countdown.css";

const TICK_MS = 1000;
/** Landing in an angel tier freezes that display: pair 2s, trio 10s, full 60s. */
const HOLD_MS: Record<number, number> = { 2: 2000, 3: 10000, 4: 60000 };

export interface FestivalCountdownProps {
  /** Epoch milliseconds. */
  target: number;
  /** Announced target, e.g. "the MeyAvatar Superhero Festival". */
  label: string;
  doneLabel?: string;
  className?: string;
}

/**
 * FestivalCountdown — DD:HH:MM:SS, vendored from `@meymatrix/ui`.
 *
 * Same behaviour as the kit: SSR-safe (renders a zeroed skeleton until the
 * first client tick), 1s interval, angel-number holds and glow, `role="timer"`
 * with the target in its label. The registry/proxy/theme hooks are gone —
 * sizes arrive through `--clock-digit` / `--clock-label` / `--clock-gap` from
 * the stage CSS, which is how the strip and the demo screen scale it.
 */
export function FestivalCountdown({
  target,
  label,
  doneLabel = "GATES OPEN",
  className = "",
}: FestivalCountdownProps) {
  const [parts, setParts] = useState<CountdownParts | null>(null);
  const [srMinute, setSrMinute] = useState("");

  useEffect(() => {
    setParts(diffParts(target));
    const id = window.setInterval(() => setParts(diffParts(target)), TICK_MS);
    const onVisible = () => {
      if (!document.hidden) setParts(diffParts(target));
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [target]);

  const day = parts?.days ?? -1;
  const hour = parts?.hours ?? -1;
  const minute = parts?.minutes ?? -1;
  useEffect(() => {
    if (!parts || parts.done) return;
    setSrMinute(`${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes until ${label}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, hour, minute]);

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

  function startHold(tier: number, disp: string[], mask: boolean[]) {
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
  }

  const rootClass = ["mey-countdown", className].filter(Boolean).join(" ");

  if (!parts) {
    return (
      <div className={rootClass} aria-hidden="true" data-mey-countdown>
        <div className="mey-countdown__skeleton">00:00:00:00</div>
      </div>
    );
  }

  if (parts.done) {
    return (
      <div className={`${rootClass} mey-countdown--done`} role="alert" data-mey-countdown>
        <p className="mey-countdown__done">{doneLabel}</p>
      </div>
    );
  }

  const shown = frozen ?? [
    pad2(parts.days),
    pad2(parts.hours),
    pad2(parts.minutes),
    pad2(parts.seconds),
  ];
  const angels =
    frozenMask ?? angelRuns([parts.days, parts.hours, parts.minutes, parts.seconds]);
  const cells: Array<[string, string]> = [
    [shown[0], "days"],
    [shown[1], "hrs"],
    [shown[2], "min"],
    [shown[3], "sec"],
  ];

  const tier = angels.filter(Boolean).length;
  const glow = (alpha: number) => `color-mix(in srgb, var(--color-accent) ${alpha}%, transparent)`;
  const tierGlow =
    tier >= 4
      ? `0 0 32px ${glow(80)}, 0 0 90px ${glow(45)}, 0 0 160px ${glow(25)}`
      : tier === 3
        ? `0 0 24px ${glow(60)}, 0 0 64px ${glow(35)}, 0 0 120px ${glow(20)}`
        : `0 0 24px ${glow(45)}`;

  const digitStyle = (angelic: boolean): CSSProperties =>
    angelic
      ? { color: "var(--color-accent)", textShadow: tierGlow }
      : {};
  const sepLinked = (i: number): boolean =>
    angels[i] && angels[i + 1] && cells[i][0] === cells[i + 1][0];

  return (
    <div className={rootClass} data-mey-countdown>
      <div
        className={
          tier >= 3 ? "mey-countdown__row mey-countdown__row--bob" : "mey-countdown__row"
        }
        role="timer"
        aria-label={`Time until ${label}, ${dayLabel(target)}`}
        aria-live="off"
        aria-atomic="true"
      >
        {cells.map(([value, unit], i) => (
          <div key={unit} className="mey-countdown__cell">
            <div className="mey-countdown__unit">
              <div className="mey-countdown__digit" style={digitStyle(angels[i])} aria-hidden="true">
                {value}
              </div>
              <div className="mey-countdown__label" aria-hidden="true">
                {unit}
              </div>
            </div>
            {i < cells.length - 1 && (
              <div
                className={
                  sepLinked(i)
                    ? "mey-countdown__sep mey-countdown__sep--angel"
                    : "mey-countdown__sep"
                }
                aria-hidden="true"
              >
                :
              </div>
            )}
          </div>
        ))}
      </div>
      <span role="status" aria-live="polite" className="mey-sr-only">
        {srMinute}
      </span>
    </div>
  );
}
