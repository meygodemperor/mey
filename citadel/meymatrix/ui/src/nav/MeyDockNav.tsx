import type { CSSProperties } from "react";
import { MeyGlyph } from "../glyphs/MeyGlyph";
import type { MeyCoreElement } from "../elements";
import "./mey-dock-nav.css";

/** One dock link. `element` renders that element's glyph above the label. */
export interface MeyDockNavItem {
  label: string;
  href: string;
  /** Glyph shown for this link (core-element geometry). */
  element?: MeyCoreElement;
  /** Open in a new tab, announced to assistive tech. */
  external?: boolean;
}

export interface MeyDockNavProps {
  items: MeyDockNavItem[];
  /** Exact-match active href (aria-current="page"). */
  activeHref?: string;
  /** Custom active test — wins over `activeHref` (use for prefix matches). */
  isActive?: (href: string) => boolean;
  /** Accessible name for the nav landmark. Default "Primary". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyDockNav — a floating bottom dock nav, the structural counterpart to
 * the top-bar MeyNav and left-rail MeyRailNav. Fixed bottom-center,
 * wallpaper-inset aware (clears the MeyCrucifix tray), pill-shaped with a
 * blurred token surface. Presentational only — server-safe, no hooks; the
 * caller drives the active item, same contract as MeyNav/MeyRailNav.
 * Apps should reserve bottom space for it (it overlays content by design).
 */
export function MeyDockNav({ items, activeHref, isActive, label = "Primary", className, style }: MeyDockNavProps) {
  const active = (href: string) =>
    isActive ? isActive(href) : activeHref !== undefined && href === activeHref;
  return (
    <nav
      data-mey-docknav
      aria-label={label}
      className={["mey-docknav", className].filter(Boolean).join(" ")}
      style={style}
    >
      <ul className="mey-docknav__list">
        {items.map((item) => {
          const isCurrent = active(item.href);
          return (
            <li key={item.href}>
              <a
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                data-mey-docknav-link
                data-active={isCurrent || undefined}
                className="mey-docknav__link"
                {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                {item.element ? <MeyGlyph element={item.element} size={18} /> : null}
                <span className="mey-docknav__label">{item.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
