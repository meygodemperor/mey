"use client";

import { useState, useEffect, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import { MeyBorderBeam } from "./ui/MeyBorderBeam";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";

export interface MeyNavItem {
  label: string;
  href: string;
}

export interface MeyNavLinkProps {
  href: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  /** Optional pass-throughs so link items can carry accessible semantics. */
  title?: string;
  role?: string;
  target?: string;
  rel?: string;
  "aria-label"?: string;
  "aria-selected"?: boolean | "true" | "false";
  "aria-current"?: "page" | "step" | "location" | "date" | "time" | "true" | "false";
}

export interface MeyNavProps {
  /** Enterprise brand — selects the token set / identity. */
  brand?: MeyEmblem;
  items: MeyNavItem[];
  /** Currently active href (the app supplies pathname; core stays framework-free). */
  activeHref?: string;
  /** Optional logo lockup rendered at the start of the rail. */
  logo?: ReactNode;
  /**
   * Optional link component (e.g. next/link) so navigation stays client-side.
   * Defaults to a plain anchor.
   */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  className?: string;
}

const AnchorLink = ({ href, className, style, children, ...rest }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

/**
 * MeyNav — the brand-aware navigation proxy.
 *
 * Renders the glass-pill top nav. The enterprise is chosen with `brand`;
 * all colors come from the brand's tokens, which are applied as CSS custom
 * properties on the nav element and cascade to the links and logo.
 */
export function MeyNav(props: MeyNavProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyNav", MeyNavImpl);
  return <Impl {...props} />;
}

function MeyNavImpl({
  brand = "meygod",
  items,
  activeHref = "/",
  logo,
  LinkComponent = AnchorLink,
  className,
}: MeyNavProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const v = getBrand(brand);
  const Link = LinkComponent;

  return (
    <nav
      data-brand={brand}
      className={cn(
        "hidden sm:flex fixed z-50 left-1/2 -translate-x-1/2 items-center rounded-[20px] px-6",
        className
      )}
      style={{
        ...v.cssVars,
        top: "20px",
        height: "68px",
        width: "calc(100% - 48px)",
        maxWidth: "1200px",
        background: v.nav.bg,
        border: v.nav.border,
        boxShadow: v.nav.shadow,
      }}
    >
      <div
        className="absolute top-0 left-[15%] right-[15%] h-px"
        style={{ background: v.nav.hairline }}
      />
      {logo && <div className="shrink-0 flex items-center">{logo}</div>}
      <div className="flex items-center ml-6 gap-1" suppressHydrationWarning>
        {items.map((link) => {
          const active = mounted && link.href === activeHref;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative text-xs font-medium uppercase tracking-wider py-2 px-3 rounded-lg transition-colors",
                active
                  ? "text-text bg-accent/8"
                  : "text-text-muted hover:text-text hover:bg-accent/5"
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
      <MeyBorderBeam color={v.nav.beamColor} duration={8} />
    </nav>
  );
}
