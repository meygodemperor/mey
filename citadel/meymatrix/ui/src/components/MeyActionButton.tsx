"use client";

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { elementMeta, isMeyCoreElement, type MeyCoreElement, type MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./mey-action-button.css";

/** Centered stroke mark. x and plus are symmetric; check, pencil, swap
 * and the arrows carry their own offsets. */
export type MeyActionIcon = "x" | "check" | "plus" | "pencil" | "arrowLeft" | "arrowUp" | "arrowRight" | "swap" | "mic" | "trash";

export type MeyActionSize = "sm" | "md" | "lg";

export interface MeyActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
  /** Style voice — which brand override renders. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Accent source. Defaults to the element when it carries one, else sun. */
  color?: MeyCoreElement;
  /** Centered stroke mark. */
  icon: MeyActionIcon;
  /** Accessible name (icon-only button). */
  label: string;
  /** Pill text — renders the extended icon + name pill instead of the circle. */
  text?: string;
  /** Link target — renders an anchor instead of a button (ignored when disabled). */
  href?: string;
  /** Circle diameter. Default "sm". */
  size?: MeyActionSize;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties, applied after the element theme. */
  cssVars?: CSSProperties;
}

export interface MeyActionButtonImplProps extends MeyActionButtonProps {
  element: MeyElement;
}

export const MEY_ACTION_DIAMETERS: Record<MeyActionSize, string> = {
  sm: "2rem",
  md: "2.5rem",
  lg: "3rem",
};

/** Per-icon optical offsets (percent of mark). Symmetric marks sit exact;
 * the check's low-left mass and the pencil's diagonal get compensating nudges. */
const ICON_OFFSET: Record<MeyActionIcon, readonly [number, number]> = {
  x: [0, 0],
  check: [2, -3],
  plus: [0, 0],
  pencil: [1, -1],
  arrowLeft: [-1, 0],
  arrowUp: [0, -1],
  arrowRight: [1, 0],
  swap: [-1, 0],
  mic: [0, 0],
  trash: [0, 0],
};

const ICON_PATH: Record<MeyActionIcon, ReactNode> = {
  x: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
  arrowLeft: <path d="M19 12H5M11 18l-6-6 6-6" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  swap: (
    <>
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  trash: <path d="M4.5 6h15M9.5 6V4h5v2M6.5 6l1 14h9l1-14M10 10.5v6M14 10.5v6" />,
};

/** Dark ink on light accents, paper on dark ones. */
export function meyActionInk(accent: string): string {
  const hex = accent.replace("#", "");
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  // High bar: only near-paper fills take dark ink. Saturated colors keep
  // the paper icon, which reads better at glyph sizes than a ratio would.
  return luminance > 0.7 ? "#1a0b0b" : "#faf8f6";
}

export function MeyActionIconMark({ icon, size = "55%" }: { icon: MeyActionIcon; size?: string }) {
  const [dx, dy] = ICON_OFFSET[icon];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={dx === 0 && dy === 0 ? undefined : { transform: `translate(${dx}%, ${dy}%)` }}
    >
      {ICON_PATH[icon]}
    </svg>
  );
}

/**
 * MeyActionButton — the elemental action button. `element` picks the style
 * voice (brands may override the whole build); `color` picks the accent
 * fill. The generic fallback is a plain circle — brands add their own
 * dressing (sun: comic ring + hard shadow).
 */
export function MeyActionButton(props: MeyActionButtonProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyActionButton");
  const Impl = resolveMeyComponent<MeyActionButtonImplProps>(
    element,
    "MeyActionButton",
    MeyActionButtonFallback,
  );
  return <Impl {...props} element={element} />;
}

function MeyActionButtonFallback({
  element,
  color,
  icon,
  label,
  text,
  href,
  size = "sm",
  type = "button",
  disabled,
  className,
  style,
  cssVars,
  onClick,
  ...rest
}: MeyActionButtonImplProps) {
  const theme = useMeyElementTheme(element);
  const accent = elementMeta(color ?? (isMeyCoreElement(element) ? element : "sun")).accent;
  const diameter = MEY_ACTION_DIAMETERS[size];
  const frame = {
    ...theme.vars,
    ...cssVars,
    width: text ? undefined : diameter,
    height: diameter,
    backgroundColor: accent,
    color: meyActionInk(accent),
    ...style,
  };
  const content = text ? (
    <>
      <span
        className="mey-action-button__mark"
        style={{ width: `calc(${diameter} * 0.55)`, height: `calc(${diameter} * 0.55)` }}
        aria-hidden="true"
      >
        <MeyActionIconMark icon={icon} size="100%" />
      </span>
      <span className="mey-action-button__text">{text}</span>
    </>
  ) : (
    <MeyActionIconMark icon={icon} />
  );
  const cls = cn("mey-action-button", `mey-action-button--${size}`, text && "mey-action-button--pill", className);
  if (href && !disabled) {
    const { ...anchorRest } = rest as AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <a
        href={href}
        aria-label={label}
        className={cls}
        style={frame}
        data-mey-action-button
        data-element={element}
        data-icon={icon}
        data-size={size}
        onClick={onClick as AnchorHTMLAttributes<HTMLAnchorElement>["onClick"]}
        {...anchorRest}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      type={type}
      aria-label={label}
      className={cls}
      style={frame}
      disabled={disabled}
      data-mey-action-button
      data-element={element}
      data-icon={icon}
      data-size={size}
      onClick={onClick}
      {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {content}
    </button>
  );
}
