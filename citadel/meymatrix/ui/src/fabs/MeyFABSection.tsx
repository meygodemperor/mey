/**
 * MeyFABSection — the page action rail. One declaration of buttons, two
 * seatings: desktop rides centered under the nav bar as icon + name pills,
 * left to right; mobile docks bottom-right above the nav as icon-only
 * circles, growing up. Floats over content — nothing reflows. Renders
 * nothing when there are no items.
 */
"use client";

import { useEffect, useState, type CSSProperties, type HTMLAttributes } from "react";
import { cn } from "../cn";
import type { MeyCoreElement, MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyActionButton, type MeyActionIcon, type MeyActionSize } from "../components/MeyActionButton";
import "./mey-fab-section.css";

export interface MeyFABItem {
  id: string;
  /** Pill text on desktop; the accessible name everywhere. */
  label: string;
  icon: MeyActionIcon;
  /** Per-button accent. Falls back to the section element. */
  color?: MeyCoreElement;
  /** Link target — renders an anchor instead of a button. */
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}

export interface MeyFABSectionProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Style voice for the rail. Falls back to MeyProvider. */
  element?: MeyElement;
  /** The page's actions, in order. Empty renders nothing. */
  items: MeyFABItem[];
  /** Accessible group name. Default "Page actions". */
  label?: string;
  /** Button size — circles and pill height alike. Default "md". */
  size?: MeyActionSize;
  /** Button size on mobile (icon circles). Default "lg". */
  compactSize?: MeyActionSize;
  /** In-flow preview instead of fixed positioning (explorer). */
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties, applied after the element theme. */
  cssVars?: CSSProperties;
}

export interface MeyFABSectionImplProps extends MeyFABSectionProps {
  element: MeyElement;
}

export function MeyFABSection(props: MeyFABSectionProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyFABSection");
  const Impl = resolveMeyComponent<MeyFABSectionImplProps>(
    element,
    "MeyFABSection",
    MeyFABSectionFallback,
  );
  return <Impl {...props} element={element} />;
}

/** Mobile cutover mirrors the sm breakpoint. Server renders the desktop row. */
function useMeyFABCompact(): boolean {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639.5px)");
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return compact;
}

function MeyFABSectionFallback({
  element,
  items,
  label = "Page actions",
  size = "md",
  compactSize = "lg",
  inline = false,
  className,
  style,
  cssVars,
  ...rest
}: MeyFABSectionImplProps) {
  const theme = useMeyElementTheme(element);
  const compact = useMeyFABCompact();
  if (!items.length) return null;
  return (
    <div
      {...rest}
      role="group"
      aria-label={label}
      data-mey-fab-section
      data-element={element}
      data-compact={compact}
      className={cn("mey-fab-section", inline && "mey-fab-section--inline", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
    >
      {items.map((item) => (
        <MeyActionButton
          key={item.id}
          element={element}
          color={item.color}
          icon={item.icon}
          label={item.label}
          size={compact ? compactSize : size}
          text={compact ? undefined : item.label}
          href={item.href}
          onClick={item.onClick}
          disabled={item.disabled}
        />
      ))}
    </div>
  );
}
