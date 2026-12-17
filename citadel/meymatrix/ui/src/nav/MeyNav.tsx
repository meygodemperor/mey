"use client";

import { useEffect, useId, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { getElementTheme, resolveMeyComponent } from "../brand/registry";
import { themeVarsFor, useMeyMode } from "../brand/MeyMode";
import { cn } from "../cn";
import type { MeyNavLinkProps } from "./MeyAxialNav";
import "./nav.css";

/** Outer header silhouette. `bar` is the full-bleed default; `pill` (floating
 * capsule, detached), `slab` (inset panel: keyline + hard shadow) and `slant`
 * (angled bottom edge) only re-shape the container. */
export type MeyNavShape = "bar" | "pill" | "slab" | "slant";

/** One nav link. `external` opens in a new tab and is announced to AT. */
export interface MeyNavItem {
  label: string;
  href: string;
  external?: boolean;
}

export interface MeyNavProps {
  /** Element brand — voices the bar background + text font. Falls back to MeyProvider. */
  element?: MeyElement;
  items: MeyNavItem[];
  /** Exact-match active href. */
  activeHref?: string;
  /** Custom active test — wins over `activeHref` (use for prefix matches). */
  isActive?: (href: string) => boolean;
  /** Logo lockup seated at the start of the rail. */
  logo?: ReactNode;
  /** End-of-rail slot (e.g. a Book CTA or mode toggle). */
  rightSlot?: ReactNode;
  /** Framework link (e.g. next/link). Defaults to a plain anchor. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  /** Pin to the top on scroll. Default true. */
  sticky?: boolean;
  /** Outer header silhouette. Default "bar". Interior is identical for all. */
  shape?: MeyNavShape;
  /** Accessible name for the <nav>. */
  label?: string;
  className?: string;
  linkClassName?: string;
  panelClassName?: string;
}

export interface MeyNavImplProps extends MeyNavProps {
  element: MeyElement;
}

const AnchorLink = ({ href, className, style, children, ...rest }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

/**
 * MeyNav — the ordinary text nav for @meymatrix/ui.
 *
 * A conventional logo / links / CTA navbar (sticky, mobile panel), the
 * counterpart to the eye-based `MeyAxialNav`. Structure is class-driven
 * (`mey-nav__*`), so an element can re-skin it without Tailwind ordering
 * fights; the bar background + text font come from the element's `nav`
 * theme, and an element may replace the whole implementation via
 * `components.MeyNav`.
 */
export function MeyNav(props: MeyNavProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyNav");
  const Impl = resolveMeyComponent<MeyNavImplProps>(element, "MeyNav", MeyNavImpl);
  return <Impl {...props} element={element} />;
}

export function MeyNavImpl({
  element,
  items,
  activeHref,
  isActive,
  logo,
  rightSlot,
  LinkComponent = AnchorLink,
  sticky = true,
  shape = "bar",
  label = "Primary",
  className,
  linkClassName,
  panelClassName,
}: MeyNavImplProps) {
  const { mode, packId } = useMeyMode();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const rawId = useId();
  const panelId = `mey-nav-panel-${rawId.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  useEffect(() => setMounted(true), []);

  // Escape closes the mobile panel.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const theme = getElementTheme(element);
  const Link = LinkComponent;

  const barStyle: CSSProperties = {
    ...themeVarsFor(element, mode, packId),
    ...({
      "--nav-font": theme.nav.font,
      "--nav-surface":
        mode === "light" ? (theme.nav.backgroundLight ?? theme.nav.background) : (theme.nav.backgroundDark ?? theme.nav.background),
    } as CSSProperties),
  };

  const itemActive = (href: string) =>
    mounted && (isActive ? isActive(href) : activeHref !== undefined && activeHref === href);

  const renderLink = (item: MeyNavItem, extra?: string) => {
    const active = itemActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        target={item.external ? "_blank" : undefined}
        rel={item.external ? "noreferrer" : undefined}
        aria-current={active ? "page" : undefined}
        className={cn("mey-nav__link", active && "mey-nav__link--active", linkClassName, extra)}
        onClick={() => setOpen(false)}
      >
        {item.label}
      </Link>
    );
  };

  return (
    <header
      data-mey-nav
      data-element={element}
      data-mode={mode}
      data-mey-nav-shape={shape}
      style={barStyle}
      className={cn("mey-nav", `mey-nav--${shape}`, sticky && "mey-nav--sticky", className)}
    >
      <nav aria-label={label} className="mey-nav__inner">
        <div className="mey-nav__logo">{logo}</div>

        <div className="mey-nav__links">
          {items.map((item) => renderLink(item))}
          {rightSlot && <span className="mey-nav__cta">{rightSlot}</span>}
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="mey-nav__toggle"
        >
          <span aria-hidden className="mey-nav__toggle-icon">
            {open ? <X size={20} /> : <Menu size={20} />}
          </span>
        </button>
      </nav>

      <div id={panelId} className={cn("mey-nav__panel", panelClassName)} hidden={!open}>
        {items.map((item) => renderLink(item, "mey-nav__link--panel"))}
        {rightSlot && <div className="mey-nav__panel-cta">{rightSlot}</div>}
      </div>
    </header>
  );
}
