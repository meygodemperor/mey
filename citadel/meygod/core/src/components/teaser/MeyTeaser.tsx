"use client";

import type { ComponentType, CSSProperties, ReactNode } from "react";
import { cn } from "../../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../../brands";
import { MeyEye, type MeyEyeBrand } from "../../eye";
import { toEyeMotion, type MeyMotion } from "../../lib/motion";
import { MeyDotsSeal } from "../comic";
import type { MeyNavLinkProps } from "../MeyNav";
import { teaserEyeBrand } from "./eye-of";

/** A slot — a node, or a render function handed the resolved API. */
export type MeyTeaserSlot<TApi> = ReactNode | ((api: TApi) => ReactNode);

/** What every slot receives — the resolved identity of this teaser. */
export interface MeyTeaserApi {
  /** Enterprise brand driving tokens + implementation overrides. */
  brand: MeyEmblem;
  /** Resolved sigil geometry for the eye. */
  eyeBrand: MeyEyeBrand;
  /** Motion policy the eye honors. */
  motion: MeyMotion;
}

/** Link props — framework links (e.g. next/link) may also carry a testid. */
export type MeyTeaserLinkProps = MeyNavLinkProps & { "data-testid"?: string };

type MeyTeaserPart =
  | "root"
  | "stage"
  | "sigil"
  | "eyebrow"
  | "title"
  | "subtext"
  | "meta"
  | "countdown"
  | "hint"
  | "actions"
  | "body";

export interface MeyTeaserProps {
  /** Enterprise brand — token set / skin / implementation overrides. */
  brand?: MeyEmblem;
  /** Sigil geometry (one of the 7 eyes). Defaults to the enterprise's own. */
  eyeBrand?: MeyEyeBrand;
  /** Small chip above the title (e.g. a `MeyTagBox`). */
  eyebrow?: ReactNode;
  /** Main title lockup (e.g. `<MeyWordmark/>`) — never hardcoded in core. */
  title?: MeyTeaserSlot<MeyTeaserApi>;
  /** One-line promise under the title, e.g. "AWAKEN SUPERHERO". */
  subtext?: ReactNode;
  /** The launch instant in the teaser's timezone, e.g. "Sun, 4 Oct 2026, 16:00". */
  dayLabel?: string;
  /** Timezone suffix after the day label, e.g. "SAST". */
  tzLabel?: string;
  /** The same instant for the visitor — rendered as "<label> your time". */
  localLabel?: string;
  /** Where the sigil points — defaults to the sibling countdown route
   * (`/awaken/countdown`). Pass null to render the sigil unlinked. */
  sigilHref?: string | null;
  /** Test hook for the sigil link. Default "teaser-sigil". */
  sigilTestId?: string;
  /** Halftone seal behind the sigil. Pass false to drop it. */
  seal?: boolean;
  /** Embedded ticker (usually `<MeyTeaserCountdown target=… />`). */
  countdown?: MeyTeaserSlot<MeyTeaserApi>;
  /** Hint line under the countdown. Defaults to the "touch the sigil" line
   * when `sigilHref` is set; pass null to suppress. */
  hint?: MeyTeaserSlot<MeyTeaserApi>;
  /** CTA row (links, `MeyButton`s …). */
  actions?: MeyTeaserSlot<MeyTeaserApi>;
  /** Extra content below the actions (release details, cards, …). */
  children?: ReactNode;
  /** Sigil motion policy. Default "auto". */
  motion?: MeyMotion;
  /** Frame link (e.g. next/link). Defaults to a plain anchor. */
  LinkComponent?: ComponentType<MeyTeaserLinkProps>;
  className?: string;
  classNames?: Partial<Record<MeyTeaserPart, string>>;
  style?: CSSProperties;
  styles?: Partial<Record<MeyTeaserPart, CSSProperties>>;
  /** Extra CSS custom properties, merged last (highest priority). */
  cssVars?: CSSProperties;
}

const DEFAULT_HINT = "Touch the sigil for the full-page countdown.";

function resolveSlot<TApi>(slot: ReactNode | ((api: TApi) => ReactNode) | undefined, api: TApi): ReactNode {
  return typeof slot === "function" ? slot(api) : slot;
}

const AnchorLink = ({ href, className, style, children, ...rest }: MeyTeaserLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

/**
 * MeyTeaser — the generic teaser showcase section.
 *
 * Standard event anatomy every Mey site reuses: linked sigil, title lockup,
 * promise line, date meta, embedded countdown, hint, CTAs, and body slots —
 * composed entirely from brand tokens and Mey* primitives. A future site
 * customizes through props (slots, classNames, cssVars), re-skins through its
 * brand's tokens, or replaces the whole implementation via
 * `components.MeyTeaser` (re-build).
 */
export function MeyTeaser(props: MeyTeaserProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyTeaser", MeyTeaserImpl);
  return <Impl {...props} />;
}

function MeyTeaserImpl({
  brand = "meygod",
  eyeBrand,
  eyebrow,
  title,
  subtext,
  dayLabel,
  tzLabel,
  localLabel,
  sigilHref = "/awaken/countdown",
  sigilTestId = "teaser-sigil",
  seal = true,
  countdown,
  hint,
  actions,
  children,
  motion = "auto",
  LinkComponent,
  className,
  classNames,
  style,
  styles,
  cssVars,
}: MeyTeaserProps) {
  const v = getBrand(brand);
  const eye = teaserEyeBrand(brand, eyeBrand);
  const Link = LinkComponent ?? AnchorLink;
  const api: MeyTeaserApi = { brand, eyeBrand: eye, motion };
  const eyeMotion = toEyeMotion(motion);

  const sigilEye = (
    <MeyEye
      brand={eye}
      fluid
      float
      bodyMotion="full"
      motion={eyeMotion}
      label={`The ${v.label} sigil — watchful eye`}
    />
  );

  const sigil = sigilHref ? (
    <Link
      href={sigilHref}
      data-testid={sigilTestId}
      aria-label="Open the full-page countdown"
      className="mx-auto block w-full cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus-visible:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--color-accent)]"
    >
      {sigilEye}
    </Link>
  ) : (
    <div className="mx-auto w-full">{sigilEye}</div>
  );

  const hintResolved = hint === undefined && sigilHref ? DEFAULT_HINT : hint;
  const hintNode = resolveSlot(hintResolved, api);

  return (
    <section
      data-mey-teaser
      data-brand={brand}
      className={cn("section section--hero relative z-10 mx-auto w-full max-w-[1200px] px-6", className, classNames?.root)}
      style={{ ...v.cssVars, ...style, ...cssVars }}
    >
      <div
        className={cn("w-full text-center", classNames?.stage)}
        style={styles?.stage}
      >
        <div className="relative mx-auto w-[240px] sm:w-[340px]">
          {seal && (
            <MeyDotsSeal
              color="color-mix(in srgb, var(--color-accent) 22%, transparent)"
              className="inset-[-12%]"
            />
          )}
          <div
            className={cn("relative z-10 w-full", classNames?.sigil)}
            style={styles?.sigil}
          >
            {sigil}
          </div>
        </div>

        {eyebrow && (
          <div className={cn("mt-5", classNames?.eyebrow)} style={styles?.eyebrow}>
            {eyebrow}
          </div>
        )}

        {title != null && (
          <div
            className={cn("mt-6 inline-block", classNames?.title)}
            style={styles?.title}
          >
            {resolveSlot(title, api)}
          </div>
        )}

        {subtext && (
          <div
            className={cn("caption-row mt-2", classNames?.subtext)}
            style={styles?.subtext}
          >
            <span className="sfx-pop">
              <span className="caption-box text-sm sm:text-base">{subtext}</span>
            </span>
          </div>
        )}

        {(dayLabel || localLabel) && (
          <div
            className={cn(
              "mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-caption)]",
              classNames?.meta
            )}
            style={styles?.meta}
          >
            {dayLabel && (
              <div>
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
        )}

        {countdown != null && (
          <div
            className={cn("mt-8 w-full max-w-2xl", classNames?.countdown)}
            style={styles?.countdown}
          >
            {resolveSlot(countdown, api)}
          </div>
        )}

        {hintNode != null && (
          <p
            className={cn(
              "mt-3 font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]",
              classNames?.hint
            )}
            style={styles?.hint}
          >
            {hintNode}
          </p>
        )}

        {actions != null && (
          <div
            className={cn(
              "mt-8 flex flex-wrap items-center justify-center gap-3",
              classNames?.actions
            )}
            style={styles?.actions}
          >
            {resolveSlot(actions, api)}
          </div>
        )}

        {children && (
          <div
            className={cn("mt-10 w-full", classNames?.body)}
            style={styles?.body}
          >
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
