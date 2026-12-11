import type { CSSProperties, ReactNode } from "react";
import { MeyGlyph } from "../glyphs/MeyGlyph";
import type { MeyCoreElement } from "../elements";
import "./mey-rail-nav.css";

/** One rail link. `element` renders that element's glyph above the label. */
export interface MeyRailNavItem {
  label: string;
  href: string;
  /** Glyph shown for this link (core-element geometry; wordmark-only
   * elements have no glyphs and cannot be rail icons). */
  element?: MeyCoreElement;
  /** Open in a new tab, announced to assistive tech. */
  external?: boolean;
}

export interface MeyRailNavProps {
  items: MeyRailNavItem[];
  /** Exact-match active href (aria-current="page"). */
  activeHref?: string;
  /** Custom active test — wins over `activeHref` (use for prefix matches). */
  isActive?: (href: string) => boolean;
  /** Brand lockup seated at the top of the rail (e.g. a small MeyEye). */
  brand?: ReactNode;
  /** Bottom-of-rail slot (mode toggle, help, avatar…). */
  footer?: ReactNode;
  /** Accessible name for the nav landmark. Default "Primary". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyRailNav — a fixed left rail nav, the structural counterpart to the
 * top-bar MeyNav. Created in loop-test round 3 because shell nav slots are
 * in-flow: a rail needs fixed positioning plus a width custom property
 * (`--mey-railnav-w`) the app uses to inset its content (see the exported
 * CSS custom property on the root; apps typically add matching padding to
 * the shell's main wrapper). Presentational only — server-safe, no hooks.
 * The active link is driven by the caller (`activeHref` / `isActive`), the
 * same contract as MeyNav.
 */
export function MeyRailNav({
  items,
  activeHref,
  isActive,
  brand,
  footer,
  label = "Primary",
  className,
  style,
}: MeyRailNavProps) {
  const active = (href: string) =>
    isActive ? isActive(href) : activeHref !== undefined && href === activeHref;
  return (
    <nav
      data-mey-railnav
      aria-label={label}
      className={["mey-railnav", className].filter(Boolean).join(" ")}
      style={style}
    >
      {brand ? <div className="mey-railnav__brand">{brand}</div> : null}
      <ul className="mey-railnav__list">
        {items.map((item) => {
          const isCurrent = active(item.href);
          return (
            <li key={item.href}>
              <a
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                data-mey-railnav-link
                data-active={isCurrent || undefined}
                className="mey-railnav__link"
                {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                {item.element ? <MeyGlyph element={item.element} size={20} /> : null}
                <span className="mey-railnav__label">{item.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
      {footer ? <div className="mey-railnav__footer">{footer}</div> : null}
    </nav>
  );
}
