"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ELEMENTS, isMeyCoreElement, type MeyCoreElement, type MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { getElementTheme, resolveMeyComponent } from "../brand/registry";
import { themeVarsFor, useMeyMode } from "../brand/MeyMode";
import { MeyEye } from "../eye/MeyEye";
import { emblemSpec } from "../emblems";
import type { MeyAxialOrigin } from "../axial/MeyAxial";
import "./voices.css";

/**
 * Base nav rows, left to right. Sun centers sun; lightning centers
 * lightning with each seat taken by its partner (fire↔wheel,
 * earth↔cross, air↔shadow, water↔tree); sky and abyss stay put.
 */
const NAV_BASE: Record<MeyAxialOrigin, MeyCoreElement[]> = {
  sun: ["abyss", "earth", "fire", "sun", "water", "air", "sky"],
  lightning: ["abyss", "cross", "wheel", "lightning", "tree", "shadow", "sky"],
};

/** Row order for an origin with a selection enthroned center.
 * A non-center selection swaps seats with the center. */
export function axialNavOrder(origin: MeyAxialOrigin, selected?: MeyElement | null): MeyCoreElement[] {
  const row = [...NAV_BASE[origin]];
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

export interface MeyAxialNavProps {
  /** Element brand — voices the bar background + text font. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Base seating. Default "sun". */
  origin?: MeyAxialOrigin;
  /** Controlled selection (enthroned center). Undefined → origin center. */
  value?: MeyElement | null;
  /** Uncontrolled initial selection. */
  defaultValue?: MeyElement | null;
  /** Selection callback. */
  onChange?: (element: MeyElement) => void;
  /** Link targets per element. Missing → button (still selects). */
  hrefs?: Partial<Record<MeyElement, string>>;
  /** Exact-match active href. */
  activeHref?: string;
  /** Static marks: no follow, no blink. */
  emblem?: boolean;
  /** Accessible label. */
  label?: string;
  /** End-of-row slot (e.g. a mode toggle). Follows the last eye. */
  rightSlot?: ReactNode;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export interface MeyAxialNavImplProps extends MeyAxialNavProps {
  element: MeyElement;
}

/**
 * MeyAxialNav — the axial navbar. Seven eyes in a row, selection
 * enthroned center (labelless, aria-labeled), plain labels beneath the
 * flanks, cult posture (desktop top bar, mobile bottom dock, icon-only).
 *
 * Geometry mirrors MeyGod's shrine nav: fluid eyes in god-exact slots,
 * center breaching its slot like the sources. Only the bar background
 * + text font are theme-voiced. An element may replace the whole
 * implementation via `components.MeyAxialNav`.
 */
export function MeyAxialNav(props: MeyAxialNavProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyAxialNav");
  const Impl = resolveMeyComponent<MeyAxialNavImplProps>(element, "MeyAxialNav", MeyAxialNavImpl);
  return <Impl {...props} element={element} />;
}

function MeyAxialNavImpl({
  element,
  origin = "sun",
  value,
  defaultValue,
  onChange,
  hrefs,
  activeHref,
  emblem,
  label = "Axial navigation",
  rightSlot,
  className,
  style,
}: MeyAxialNavImplProps) {
  const { mode } = useMeyMode();
  const [inner, setInner] = useState<MeyElement | null>(defaultValue ?? null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const selected = value !== undefined ? value : inner;
  const row = axialNavOrder(origin, selected);
  const center = row.length >> 1;

  const theme = getElementTheme(element);
  const barStyle: CSSProperties = {
    ...themeVarsFor(element, mode),
    ...({ "--nav-font": theme.nav.font } as CSSProperties),
    background: theme.nav.background,
    ...style,
  };

  const select = (next: MeyElement) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  return (
    <nav
      aria-label={label}
      className={[
        "mey-axial-nav",
        `mey-axial-nav--${element}`,
        "fixed inset-x-2 bottom-2 z-50 rounded-2xl backdrop-blur-md sm:sticky sm:mx-6 sm:top-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={barStyle}
      data-mey-axial-nav
      data-element={element}
      data-origin={origin}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-around px-3 py-1 sm:px-5">
        {row.map((item, i) => {
          const isCenter = i === center;
          const side = isCenter ? "center" : i < center ? "flank-left" : "flank-right";
          const href = hrefs?.[item];
          const active = mounted && activeHref !== undefined && href !== undefined && href === activeHref;
          const eyeLabel = `${elementLabel(item)} eye`;

          if (isCenter) {
            const centerGlow = { filter: `drop-shadow(0 0 12px ${emblemSpec(item).accent}59)` } as CSSProperties;
            const centerInner = (
              <span className="absolute left-1/2 top-1/2 block w-full -translate-x-1/2 -translate-y-1/2 sm:w-[120px]" style={centerGlow}>
                <MeyEye element={item} fluid emblem={emblem} label={eyeLabel} />
              </span>
            );
            const centerClasses = "mey-nav-item mey-nav-item--center relative block h-8 w-20 shrink-0 sm:w-[104px]";
            if (href !== undefined) {
              return (
                <a
                  key={item}
                  href={href}
                  className={centerClasses}
                  aria-label={elementLabel(item)}
                  aria-current={active ? "page" : undefined}
                  onClick={() => select(item)}
                >
                  {centerInner}
                </a>
              );
            }
            return (
              <button key={item} type="button" className={centerClasses} aria-label={elementLabel(item)} onClick={() => select(item)}>
                {centerInner}
              </button>
            );
          }

          const flankInner = (
            <>
              <span className="block w-6 sm:w-7">
                <MeyEye element={item} fluid emblem={emblem} label={eyeLabel} />
              </span>
              <span
                className="mey-nav-label text-[11px] font-bold uppercase tracking-[0.12em] text-foreground"
                style={{ fontFamily: "var(--nav-font)" }}
              >
                {elementLabel(item)}
              </span>
            </>
          );
          const flankClasses = [
            `mey-nav-item mey-nav-item--${side}`,
            "flex flex-col items-center gap-0.5 px-0.5 transition-transform hover:-translate-y-0.5 sm:px-1",
            active && "underline decoration-primary underline-offset-8",
          ]
            .filter(Boolean)
            .join(" ");
          if (href !== undefined) {
            return (
              <a
                key={item}
                href={href}
                className={flankClasses}
                aria-current={active ? "page" : undefined}
                onClick={() => select(item)}
              >
                {flankInner}
              </a>
            );
          }
          return (
            <button key={item} type="button" className={flankClasses} onClick={() => select(item)}>
              {flankInner}
            </button>
          );
        })}
        {rightSlot && <div className="mey-nav-right-slot flex shrink-0 items-center pl-2">{rightSlot}</div>}
      </div>
    </nav>
  );
}
