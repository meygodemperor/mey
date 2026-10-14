"use client";

import {
  Fragment,
  useEffect,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "../../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../../brands";
import { MeyEye, type MeyEyeBrand } from "../../eye";
import { toEyeMotion, type MeyMotion } from "../../lib/motion";
import {
  angelRuns,
  pad2,
  type TeaserParts,
  type TeaserPhase,
} from "../../lib/teaser-date";
import { useTeaserCountdown, useTeaserPhase } from "../../lib/use-teaser-countdown";
import { MeyCard } from "../MeyCard";
import type { MeyNavLinkProps } from "../MeyNav";
import { teaserEyeBrand } from "./eye-of";
import type { MeyTeaserSlot } from "./MeyTeaser";

/** What every countdown slot receives — identity + live ticker state. */
export interface MeyTeaserCountdownApi {
  brand: MeyEmblem;
  eyeBrand: MeyEyeBrand;
  motion: MeyMotion;
  target: number;
  phase: TeaserPhase;
  parts: TeaserParts | null;
}

/** One DD:HH:MM:SS cell, handed to `renderCell` overrides. */
export interface MeyTeaserCell {
  value: string;
  label: string;
  angelic: boolean;
  index: number;
}

/** Link props — framework links (e.g. next/link) may also carry a testid. */
export type MeyTeaserCountdownLinkProps = MeyNavLinkProps & { "data-testid"?: string };

type MeyTeaserCountdownPart =
  | "root"
  | "frame"
  | "sigil"
  | "title"
  | "meta"
  | "timer"
  | "done"
  | "live"
  | "notify";

export interface MeyTeaserCountdownProps {
  /** Launch instant — ms epoch. Required; events resolve it themselves. */
  target: number;
  /** Enterprise brand — token set / skin / implementation overrides. */
  brand?: MeyEmblem;
  /** Sigil geometry (one of the 7 eyes). Defaults to the enterprise's own. */
  eyeBrand?: MeyEyeBrand;
  /** Sigil link back to the showcase. The eye renders only when set. */
  backHref?: string;
  /** Test hook for the back link. Default "teaser-countdown-back". */
  backTestId?: string;
  /** Title lockup (e.g. `<MeyWordmark/>`) — never hardcoded in core. */
  title?: MeyTeaserSlot<MeyTeaserCountdownApi>;
  /** The launch instant in the teaser's timezone. */
  dayLabel?: string;
  /** Timezone suffix after the day label, e.g. "SAST". */
  tzLabel?: string;
  /** The same instant for the visitor — rendered as "<label> your time". */
  localLabel?: string;
  /** What the timer reads at T-0. Default "AWAKENED". */
  doneLabel?: string;
  /** "live" window after T-0 (ms) — zero (default) means countdown → ended. */
  liveWindowMs?: number;
  /** Slot shown during the live window (video, banner, …). */
  live?: MeyTeaserSlot<MeyTeaserCountdownApi>;
  /** Extra content under the done label. */
  ended?: MeyTeaserSlot<MeyTeaserCountdownApi>;
  /** Panel under the timer before T-0 (notify/CTA copy). */
  notify?: MeyTeaserSlot<MeyTeaserCountdownApi>;
  /** Replace the default digit cell rendering entirely. */
  renderCell?: (cell: MeyTeaserCell, api: MeyTeaserCountdownApi) => ReactNode;
  /** Glow angel-number cells (11:11, 66:66 …). Default true. */
  useAngelicGlow?: boolean;
  /** Wrap the countdown in a brand card. Default "none". */
  frame?: "none" | "card";
  /** Screen-reader strings — timer label + the per-minute status line. */
  a11yLabels?: {
    timer?: string;
    status?: (parts: TeaserParts) => string;
  };
  /** Sigil motion policy. Default "auto". */
  motion?: MeyMotion;
  /** Frame link (e.g. next/link). Defaults to a plain anchor. */
  LinkComponent?: ComponentType<MeyTeaserCountdownLinkProps>;
  className?: string;
  classNames?: Partial<Record<MeyTeaserCountdownPart, string>>;
  style?: CSSProperties;
  styles?: Partial<Record<MeyTeaserCountdownPart, CSSProperties>>;
  /** Extra CSS custom properties, merged last (highest priority). */
  cssVars?: CSSProperties;
}

const CELL_LABELS = ["Days", "Hours", "Mins", "Secs"] as const;

/* Angel tiers — pair glows, trio blazes, full house burns. Accent-tinted
 * through the token so every brand lights in its own color. */
const GLOW_PAIR =
  "0 0 24px color-mix(in srgb, var(--color-accent) 45%, transparent)";
const GLOW_TRIO =
  "0 0 24px color-mix(in srgb, var(--color-accent) 60%, transparent), 0 0 64px color-mix(in srgb, var(--color-accent) 35%, transparent), 0 0 120px color-mix(in srgb, var(--color-accent) 20%, transparent)";
const GLOW_FULL =
  "0 0 32px color-mix(in srgb, var(--color-accent) 80%, transparent), 0 0 90px color-mix(in srgb, var(--color-accent) 45%, transparent), 0 0 160px color-mix(in srgb, var(--color-accent) 25%, transparent)";

function resolveSlot<TApi>(
  slot: MeyTeaserSlot<TApi> | undefined,
  api: TApi
): ReactNode {
  return typeof slot === "function" ? slot(api) : slot;
}

const AnchorLink = ({
  href,
  className,
  style,
  children,
  ...rest
}: MeyTeaserCountdownLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

/**
 * MeyTeaserCountdown — the generic ticking showcase countdown.
 *
 * SSR-safe DD:HH:MM:SS ticker with the standard phase machine
 * (countdown → optional live → ended), angel-number glow, a back sigil,
 * and notify/ended slots — all token-driven. A future site customizes
 * through props, re-skins through its brand's tokens, replaces cells via
 * `renderCell`, or replaces the whole implementation via
 * `components.MeyTeaserCountdown` (re-build).
 */
export function MeyTeaserCountdown(props: MeyTeaserCountdownProps) {
  const Impl = resolveMeyComponent(
    props.brand,
    "MeyTeaserCountdown",
    MeyTeaserCountdownImpl
  );
  return <Impl {...props} />;
}

function MeyTeaserCountdownImpl({
  target,
  brand = "meygod",
  eyeBrand,
  backHref,
  backTestId = "teaser-countdown-back",
  title,
  dayLabel,
  tzLabel,
  localLabel,
  doneLabel = "AWAKENED",
  liveWindowMs = 0,
  live,
  ended,
  notify,
  renderCell,
  useAngelicGlow = true,
  frame = "none",
  a11yLabels,
  motion = "auto",
  LinkComponent,
  className,
  classNames,
  style,
  styles,
  cssVars,
}: MeyTeaserCountdownProps) {
  const v = getBrand(brand);
  const eye = teaserEyeBrand(brand, eyeBrand);
  const Link = LinkComponent ?? AnchorLink;
  const eyeMotion = toEyeMotion(motion);

  const parts = useTeaserCountdown(target);
  const phase = useTeaserPhase(target, liveWindowMs);
  const resolvedPhase: TeaserPhase =
    phase ?? (parts?.done ? "ended" : "countdown");

  const [sr, setSr] = useState("");
  useEffect(() => {
    if (!parts || parts.done) return;
    setSr(
      a11yLabels?.status?.(parts) ??
        `${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes remaining`
    );
  }, [parts, a11yLabels]);

  const api: MeyTeaserCountdownApi = {
    brand,
    eyeBrand: eye,
    motion,
    target,
    phase: resolvedPhase,
    parts,
  };

  /* ---- regions ------------------------------------------------------- */

  const backSigil = backHref ? (
    <div className="mx-auto mb-4 w-[180px] sm:w-[240px]">
      <Link
        href={backHref}
        data-testid={backTestId}
        aria-label="Back to the teaser"
        className="mx-auto block w-full cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus-visible:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--color-accent)]"
      >
        <MeyEye
          brand={eye}
          fluid
          float
          bodyMotion="full"
          motion={eyeMotion}
          label={`The ${v.label} sigil — watchful eye`}
        />
      </Link>
    </div>
  ) : null;

  const meta =
    dayLabel || localLabel ? (
      <div
        className={cn(
          "mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-caption)]",
          classNames?.meta
        )}
        style={styles?.meta}
      >
        {dayLabel && (
          <div className="text-[var(--color-accent)]">
            {dayLabel}
            {tzLabel ? ` ${tzLabel}` : ""}
          </div>
        )}
        {localLabel && (
          <div className="mt-0.5 opacity-75" suppressHydrationWarning>
            {localLabel} your time
          </div>
        )}
      </div>
    ) : null;

  let region: ReactNode;
  if (!parts) {
    region = (
      <div
        aria-hidden="true"
        className={cn("animate-pulse", classNames?.timer)}
        style={styles?.timer}
      >
        <div className="font-[family-name:var(--font-hero)] text-4xl tracking-widest text-[var(--color-caption)] sm:text-6xl">
          00:00:00:00
        </div>
      </div>
    );
  } else if (resolvedPhase === "live" && live != null) {
    region = (
      <div
        data-testid="teaser-live"
        className={cn("mt-8", classNames?.live)}
        style={styles?.live}
      >
        {resolveSlot(live, api)}
      </div>
    );
  } else if (parts.done) {
    region = (
      <div
        data-testid="teaser-ended"
        role="alert"
        className={cn("mt-2", classNames?.done)}
        style={styles?.done}
      >
        <p
          className="font-[family-name:var(--font-hero)] text-4xl tracking-widest sm:text-6xl"
          style={{ color: "var(--color-primary, var(--color-accent))" }}
        >
          {doneLabel}
        </p>
        {ended != null && <div className="mt-4">{resolveSlot(ended, api)}</div>}
      </div>
    );
  } else {
    const vals = [parts.days, parts.hours, parts.minutes, parts.seconds];
    const angels = useAngelicGlow ? angelRuns(vals) : [false, false, false, false];
    const tier = angels.filter(Boolean).length;
    const tierGlow = tier >= 4 ? GLOW_FULL : tier === 3 ? GLOW_TRIO : GLOW_PAIR;
    const cells: MeyTeaserCell[] = vals.map((n, i) => ({
      value: pad2(n),
      label: CELL_LABELS[i],
      angelic: angels[i],
      index: i,
    }));

    region = (
      <div
        role="timer"
        aria-label={
          a11yLabels?.timer ??
          (dayLabel ? `Time until ${dayLabel}` : "Countdown timer")
        }
        aria-live="off"
        aria-atomic="true"
        className={cn("mt-8", classNames?.timer)}
        style={styles?.timer}
      >
        <div className="flex items-start justify-center gap-5 sm:gap-10">
          {cells.map((cell) =>
            renderCell ? (
              <Fragment key={cell.label}>{renderCell(cell, api)}</Fragment>
            ) : (
              <div key={cell.label} className="text-center">
                <div
                  className="font-[family-name:var(--font-hero)] text-4xl leading-none sm:text-6xl"
                  style={
                    cell.angelic
                      ? { color: "var(--color-accent)", textShadow: tierGlow }
                      : { color: "var(--color-primary, var(--color-accent))" }
                  }
                >
                  {cell.value}
                </div>
                <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
                  {cell.label}
                </div>
              </div>
            )
          )}
        </div>
        <span role="status" aria-live="polite" className="sr-only">
          {sr}
        </span>
      </div>
    );
  }

  const notifyNode =
    notify != null && (!parts || !parts.done)
      ? resolveSlot(notify, api)
      : null;

  const content = (
    <>
      {backSigil}
      {title != null && (
        <div
          className={cn("mt-1 flex justify-center", classNames?.title)}
          style={styles?.title}
        >
          {resolveSlot(title, api)}
        </div>
      )}
      {meta}
      {region}
      {notifyNode != null && (
        <div
          className={cn("mt-8", classNames?.notify)}
          style={styles?.notify}
        >
          {notifyNode}
        </div>
      )}
    </>
  );

  const stage = (
    <div
      className={cn("w-full text-center", classNames?.frame)}
      style={styles?.frame}
    >
      {content}
    </div>
  );

  return (
    <div
      data-mey-teaser-countdown
      data-brand={brand}
      data-testid="teaser-countdown"
      className={cn("w-full", className, classNames?.root)}
      style={{ ...v.cssVars, ...style, ...cssVars }}
    >
      {frame === "card" ? (
        <MeyCard
          brand={brand}
          className="mx-auto w-full max-w-3xl px-6 py-10 sm:px-10 sm:py-12"
        >
          {stage}
        </MeyCard>
      ) : (
        stage
      )}
    </div>
  );
}
