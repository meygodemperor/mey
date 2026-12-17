"use client";

import { useEffect, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { ELEMENTS, isMeyCoreElement, type MeyCoreElement, type MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { getElementTheme, resolveMeyComponent } from "../brand/registry";
import { getElementFont } from "../brand/fonts";
import { themeVarsFor, useMeyMode } from "../brand/MeyMode";
import { MeyEye } from "../eye/MeyEye";
import { MeyEyeTag } from "../eye/MeyEyeTag";
import { emblemSpec } from "../emblems";
import type { MeyAxialOrigin } from "../axial/MeyAxial";
import "./voices.css";

/**
 * Base nav rows, left to right. Sun centers sun; lightning centers lightning
 * with each seat taken by its partner (fire↔wheel, earth↔cross,
 * air↔shadow, water↔tree); sky and abyss stay put.
 */
const NAV_BASE: Record<MeyAxialOrigin, MeyCoreElement[]> = {
  sun: ["abyss", "earth", "fire", "sun", "water", "air", "sky"],
  lightning: ["abyss", "cross", "wheel", "lightning", "tree", "shadow", "sky"],
};

/** Row order for an origin with a selection enthroned center.
 * A non-center selection swaps seats with the center. An explicit `order`
 * overrides the origin's base row (e.g. a brand's own seating). */
export function axialNavOrder(
  origin: MeyAxialOrigin,
  selected?: MeyElement | null,
  order?: MeyCoreElement[],
): MeyCoreElement[] {
  const row = [...(order ?? NAV_BASE[origin])];
  const center = row.length >> 1;
  if (selected == null || selected === row[center]) return row;
  if (!isMeyCoreElement(selected)) return row;
  const seat = row.indexOf(selected);
  if (seat === -1) return row;
  row[seat] = row[center];
  row[center] = selected;
  return row;
}

export function axialNavCenter(origin: MeyAxialOrigin): MeyCoreElement {
  return NAV_BASE[origin][NAV_BASE[origin].length >> 1];
}

function elementLabel(element: MeyElement): string {
  return ELEMENTS.find((e) => e.id === element)?.label ?? element;
}

/** Framework link contract — mirrors `@meygod/core`'s nav link so an app can
 * inject next/link. `onClick` lets the item still select on navigate. */
export interface MeyNavLinkProps {
  href: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  title?: string;
  role?: string;
  target?: string;
  rel?: string;
  "aria-label"?: string;
  "aria-current"?: "page" | "step" | "location" | "date" | "time" | "true" | "false";
  onClick?: () => void;
}

export interface MeyAxialNavProps {
  /** Element brand — voices the bar background + text font. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Base seating. Default "sun". */
  origin?: MeyAxialOrigin;
  /** Explicit base row, overriding `origin`'s. Lets a brand seat its own canon. */
  order?: MeyCoreElement[];
  /** Controlled selection (enthroned center). Undefined → origin center. */
  value?: MeyElement | null;
  /** Uncontrolled initial selection. */
  defaultValue?: MeyElement | null;
  /** Selection callback. */
  onChange?: (element: MeyElement) => void;
  /** Link targets per element. Missing → button (still selects). */
  hrefs?: Partial<Record<MeyElement, string>>;
  /** Label overrides per element (flank text + center plate/aria). */
  labels?: Partial<Record<MeyElement, string>>;
  /** Exact-match active href. */
  activeHref?: string;
  /** Custom active test — wins over `activeHref`. Use for prefix matches. */
  isActive?: (href: string) => boolean;
  /** Static marks: no follow, no blink. */
  emblem?: boolean;
  /** Accessible label. */
  label?: string;
  /** DEPRECATED — eyes-only law: the axial row renders eyes only, so new code must never pass this. Sign-out/account and mode switchers belong in page, footer, or settings surfaces, never the nav row. Kept only so legacy AppSeatNav copies in apps not yet re-synced from the template keep compiling; removal follows their re-sync.
   * @deprecated Eyes only — mount account/mode controls in a page/footer surface instead (see the mey-new-app skill, "Nav law").
   */
  rightSlot?: ReactNode;
  /** CSS custom properties for the centre MeyEyeTag, applied after its
   * inline theme vars (via MeyEyeTag's `cssVars`) so an app can re-voice
   * the centre tag plate without literal-hex CSS overrides. */
  centerTagCssVars?: CSSProperties;
  /** Rotation (deg) forwarded to the centre MeyEyeTag's rotate prop
   * (sets --mey-eye-tag-tilt). Omitted = the voice default (fire -2, else 0). */
  centerTagRotate?: number;
  /** Framework link (e.g. next/link). Defaults to a plain anchor. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  /** In-flow instead of fixed. Pages pass nothing (fixed top bar / bottom
   * dock); docs & explorer previews pass `inline` to contain the bar. */
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export interface MeyAxialNavImplProps extends MeyAxialNavProps {
  element: MeyElement;
}

const AnchorLink = ({ href, className, style, children, ...rest }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

/**
 * MeyAxialNav — the axial navbar. Seven eyes in a row, selection
 * enthroned center (labelless, aria-labeled), plain labels beneath the
 * flanks, cult posture (desktop top bar, mobile bottom dock, icon-only).
 *
 * Geometry mirrors MeyGod's shrine nav: fluid eyes in god-exact slots,
 * center breaching its slot like the sources. Only the bar background
 * + text font are theme-voiced; the selected centre is instance-local
 * unless `value` is supplied. An element may replace the whole
 * implementation via `components.MeyAxialNav`.
 *
 * Eyes only (owner law): the row renders the seven eyes and the centre
 * tag plate — nothing else. Sign-out/account controls and Deep/Ice (or
 * Night/Day) mode switchers live in page/footer/settings surfaces,
 * never in this row. The deprecated `rightSlot` prop (below) is legacy
 * compat for not-yet-re-synced AppSeatNav copies only; new code must
 * not pass it. (This law is MeyAxialNav-specific — the ordinary text
 * nav `MeyNav` keeps its legitimate CTA `rightSlot`.)
 */
export function MeyAxialNav(props: MeyAxialNavProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyAxialNav");
  const Impl = resolveMeyComponent<MeyAxialNavImplProps>(element, "MeyAxialNav", MeyAxialNavImpl);
  return <Impl {...props} element={element} />;
}

export function MeyAxialNavImpl({
  element,
  origin = "sun",
  order,
  value,
  defaultValue,
  onChange,
  hrefs,
  labels,
  activeHref,
  isActive,
  emblem,
  label = "Axial navigation",
  rightSlot,
  centerTagCssVars,
  centerTagRotate,
  LinkComponent = AnchorLink,
  inline,
  className,
  style,
}: MeyAxialNavImplProps) {
  const { mode } = useMeyMode();
  const [inner, setInner] = useState<MeyElement | null>(defaultValue ?? null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const selected = value !== undefined ? value : inner;
  const row = axialNavOrder(origin, selected, order);
  const center = row.length >> 1;

  const theme = getElementTheme(element);
  const barStyle: CSSProperties = {
    ...themeVarsFor(element, mode),
    ...({ "--nav-font": getElementFont(element, "label") } as CSSProperties),
    ...style,
  };
  const navBg =
    mode === "light"
      ? (theme.nav.backgroundLight ?? theme.nav.background)
      : (theme.nav.backgroundDark ?? theme.nav.background);
  const navStyle: CSSProperties = {
    background: `var(--mey-nav-bg, ${navBg})`,
    boxShadow: "var(--mey-nav-shadow, none)",
  };

  const Link = LinkComponent;

  const select = (next: MeyElement) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const labelOf = (el: MeyElement) => labels?.[el] ?? elementLabel(el);
  const isItemActive = (href?: string) => {
    if (!mounted || href === undefined) return false;
    return isActive ? isActive(href) : activeHref !== undefined && href === activeHref;
  };

  const left = row.slice(0, center);
  const right = row.slice(center + 1);
  const centerEl = row[center];
  const centerHref = hrefs?.[centerEl];
  const centerActive = isItemActive(centerHref);
  const centerGlow = { "--mey-eye-glow": `drop-shadow(0 0 12px ${emblemSpec(centerEl).accent}59)` } as CSSProperties;
  const centerLabel = labelOf(centerEl);
  // The centre title now rides the eye itself. The nav only chooses the
  // voice preset: fire switches solid/ink on selection, sun takes the solid
  // comic plate, the rest ride accent. `voices.css` keeps the
  // element-specific plate skin.
  const centerVariant = element === "fire" ? (centerActive ? "solid" : "ink") : element === "sun" ? "solid" : "accent";
  const centerTag = (
    <MeyEyeTag
      element={element}
      variant={centerVariant}
      size={element === "fire" ? "lg" : "md"}
      rotate={centerTagRotate ?? (element === "fire" ? -2 : 0)}
      cssVars={centerTagCssVars}
      className="mey-axial-nav__center-tag"
    >
      {centerLabel}
    </MeyEyeTag>
  );

  const renderFlank = (item: MeyCoreElement, side: "flank-left" | "flank-right") => {
    const href = hrefs?.[item];
    const active = isItemActive(href);
    const classes = [
      `mey-nav-item mey-nav-item--${side}`,
      "flex min-w-0 flex-1 flex-col items-center gap-0.5 px-0.5 transition-transform hover:-translate-y-0.5 sm:px-1",
      active && "underline decoration-primary underline-offset-8",
    ]
      .filter(Boolean)
      .join(" ");
    const seatStyle = { color: "var(--foreground)" } as CSSProperties;
    const inner = (
      <>
        <span className="block w-full max-w-8 min-w-0 -mt-2 -mb-4 sm:w-16 sm:max-w-none sm:-mt-6 sm:-mb-6">
          <MeyEye element={item} fluid emblem={emblem} label={`${labelOf(item)} eye`} />
        </span>
        <span className="mey-nav-label block max-w-full truncate" style={{ fontFamily: "var(--nav-font)" }}>
          {labelOf(item)}
        </span>
      </>
    );
    if (href !== undefined) {
      return (
        <Link
          key={item}
          href={href}
          className={classes}
          data-element={item}
          style={seatStyle}
          aria-current={active ? "page" : undefined}
          onClick={() => select(item)}
        >
          {inner}
        </Link>
      );
    }
    return (
      <button key={item} type="button" className={classes} data-element={item} style={seatStyle} onClick={() => select(item)}>
        {inner}
      </button>
    );
  };

  const centerClasses = "mey-nav-item mey-nav-item--center relative block h-8 w-20 shrink-0 sm:w-[104px]";
  const centerInner = (
    <span className="absolute left-1/2 top-1/2 block w-full -translate-x-1/2 -translate-y-1/2 sm:w-[120px]" style={centerGlow}>
      <MeyEye
        element={centerEl}
        fluid
        emblem={emblem}
        label={`${centerLabel} eye`}
        bottomTag={centerTag}
      />
    </span>
  );

  return (
    <>
      {/* Mobile dock fade: subtle vignette melting the page into the nav. */}
      {!inline && (
        <div
          aria-hidden
          className="mey-axial-nav-fade pointer-events-none fixed inset-x-0 bottom-0 z-40 h-44 sm:hidden"
          style={{
            background:
              "linear-gradient(to top, var(--background, #141003) 30%, transparent), radial-gradient(rgba(26,11,11,0.10) 1px, transparent 1.2px)",
            backgroundSize: "auto, 9px 9px",
            maskImage: "linear-gradient(to top, black 55%, transparent)",
            WebkitMaskImage: "linear-gradient(to top, black 55%, transparent)",
          }}
        />
      )}
      <header
        className={[
          "mey-axial-nav",
          `mey-axial-nav--${element}`,
          inline
            ? "relative w-full"
            : "fixed bottom-[calc(0.5rem+env(safe-area-inset-bottom,0px))] left-1/2 top-auto z-50 w-[calc(100%-2rem)] max-w-[1200px] -translate-x-1/2 sm:bottom-auto sm:top-12",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        style={barStyle}
        data-mey-axial-nav
        data-element={element}
        data-origin={origin}
        data-selected={selected ?? undefined}
        data-center={centerEl}
        data-center-selected={centerActive ? "true" : undefined}
      >
        <nav
          aria-label={label}
          className="flex items-center justify-between rounded-2xl px-3 py-1 backdrop-blur-md sm:px-5"
          style={navStyle}
        >
          <div className="flex min-w-0 flex-1 items-center justify-around">
            {left.map((item) => renderFlank(item, "flank-left"))}
          </div>

          {centerHref !== undefined ? (
            <Link
              href={centerHref}
              className={centerClasses}
              data-element={centerEl}
              aria-label={labelOf(centerEl)}
              aria-current={centerActive ? "page" : undefined}
              onClick={() => select(centerEl)}
            >
              {centerInner}
            </Link>
          ) : (
            <button
              type="button"
              className={centerClasses}
              data-element={centerEl}
              aria-label={labelOf(centerEl)}
              onClick={() => select(centerEl)}
            >
              {centerInner}
            </button>
          )}

          <div className="flex min-w-0 flex-1 items-center justify-around">
            {right.map((item) => renderFlank(item, "flank-right"))}
          </div>

          {rightSlot && <div className="mey-nav-right-slot flex shrink-0 items-center pl-2">{rightSlot}</div>}
        </nav>
      </header>
    </>
  );
}
