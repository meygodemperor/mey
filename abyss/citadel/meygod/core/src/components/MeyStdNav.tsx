"use client";

import { useState, useEffect, type ComponentType, type ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";
import type { MeyNavLinkProps } from "./MeyNav";

export interface MeyStdNavItem {
  label: string;
  href: string;
  external?: boolean;
}

export type MeyStdNavAlign = "center" | "right";

export interface MeyStdNavProps {
  /** Enterprise brand — selects the token set. */
  brand?: MeyEmblem;
  items: MeyStdNavItem[];
  /** Currently active href (the app supplies pathname; core stays framework-free). */
  activeHref?: string;
  /** Logo lockup rendered left — plain ReactNode, never a sigil. */
  logo?: ReactNode;
  /** Link alignment: center clusters links mid-bar, right pushes them right. */
  align?: MeyStdNavAlign;
  /** Sticky in-flow bar (default true). Set false for static placement. */
  sticky?: boolean;
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  /** Extra node right of links (e.g. CTA / customize trigger). */
  rightSlot?: ReactNode;
  ariaLabel?: string;
  className?: string;
  linkClassName?: string;
  panelClassName?: string;
}

const AnchorLink = ({ href, className, style, children, ...rest }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

/**
 * MeyStdNav — the standard top navbar.
 *
 * Monochrome, framework-free, brand-aware: logo left, links center/right,
 * mobile hamburger, sticky by default. No MeyEye, no MeyBorderBeam, no accent
 * hues — active state uses text/underline neutrals only.
 */
export function MeyStdNav(props: MeyStdNavProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyStdNav", MeyStdNavImpl);
  return <Impl {...props} />;
}

function MeyStdNavImpl({
  brand = "meygod",
  items,
  activeHref = "/",
  logo,
  align = "right",
  sticky = true,
  LinkComponent = AnchorLink,
  rightSlot,
  ariaLabel = "Primary",
  className,
  linkClassName,
  panelClassName,
}: MeyStdNavProps) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => setMounted(true), []);

  const v = getBrand(brand);
  const Link = LinkComponent;

  return (
    <header
      data-brand={brand}
      className={cn(sticky && "sticky top-0", "z-50 w-full", className)}
      style={{
        ...v.cssVars,
        background: "var(--color-bg, #121110)",
        borderBottom: "1px solid var(--color-line, #33302c)",
      }}
    >
      <nav
        aria-label={ariaLabel}
        className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-4 sm:px-6"
      >
        {logo && <div className="flex shrink-0 items-center">{logo}</div>}

        <div
          className={cn(
            "hidden items-center gap-1 md:flex",
            align === "center" && "absolute left-1/2 -translate-x-1/2"
          )}
          suppressHydrationWarning
        >
          {items.map((link) => {
            const active = mounted && link.href === activeHref;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noreferrer" : undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "text-text underline decoration-current underline-offset-8"
                    : "text-text-muted hover:text-text",
                  linkClassName
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-3 md:flex">{rightSlot}</div>

        <button
          type="button"
          className="inline-flex shrink-0 items-center justify-center rounded-md p-2 text-text-muted hover:text-text md:hidden"
          aria-expanded={open}
          aria-controls="meystdnav-panel"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span aria-hidden="true" className="block w-5 text-center text-lg leading-none">
            {open ? "✕" : "☰"}
          </span>
        </button>
      </nav>

      {open && (
        <div
          id="meystdnav-panel"
          className={cn("border-t px-4 pb-4 pt-2 md:hidden", panelClassName)}
          style={{
            borderColor: "var(--color-line, #33302c)",
            background: "var(--color-bg, #121110)",
          }}
        >
          <div className="flex flex-col gap-1" suppressHydrationWarning>
            {items.map((link) => {
              const active = mounted && link.href === activeHref;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noreferrer" : undefined}
                  className={cn(
                    "rounded-md px-3 py-2.5 text-sm font-medium",
                    active ? "text-text underline decoration-current underline-offset-8" : "text-text-muted",
                    linkClassName
                  )}
                >
                  <span onClick={() => setOpen(false)} className="block w-full">
                    {link.label}
                  </span>
                </Link>
              );
            })}
            {rightSlot && <div className="mt-2 flex flex-col gap-2">{rightSlot}</div>}
          </div>
        </div>
      )}
    </header>
  );
}
