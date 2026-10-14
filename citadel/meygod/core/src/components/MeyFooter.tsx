import type { ComponentType, ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, resolveMeyComponent, type MeyEmblem } from "../brands";
import type { MeyNavLinkProps } from "./MeyNav";

export interface MeyFooterLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface MeyFooterProps {
  /** Enterprise brand — selects the token set / identity. */
  brand?: MeyEmblem;
  /** Links rendered as a centered rail. */
  links?: MeyFooterLink[];
  /** Creed / tagline line above the links. */
  creed?: ReactNode;
  /** Brand mark slot rendered above the creed (e.g. a MeyWordmark). */
  mark?: ReactNode;
  /** Legal / copyright line at the very bottom. */
  legal?: ReactNode;
  /** Optional link component (e.g. next/link) so navigation stays client-side. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  className?: string;
}

const AnchorLink = ({ href, className, style, children, ...rest }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style} {...rest}>
    {children}
  </a>
);

/**
 * MeyFooter — the standard, brand-aware footer.
 *
 * Framework-free and reusable across every Mey app: a brand-mark slot, a creed
 * line, a centered rail of links, and a legal line. All colors come from the
 * active brand's tokens (applied as CSS custom properties), so an enterprise
 * re-skins it without forking. A brand may replace the implementation via
 * `components.MeyFooter` (re-build), same as every other `Mey*` component.
 */
export function MeyFooter(props: MeyFooterProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyFooter", MeyFooterImpl);
  return <Impl {...props} />;
}

function MeyFooterImpl({
  brand = "meygod",
  links = [],
  creed,
  mark,
  legal,
  LinkComponent = AnchorLink,
  className,
}: MeyFooterProps) {
  const v = getBrand(brand);
  const Link = LinkComponent;

  return (
    <footer
      data-brand={brand}
      className={cn("relative z-10 border-t border-line px-6 py-12 text-center", className)}
      style={v.cssVars}
    >
      {mark && <div className="mb-4 flex justify-center">{mark}</div>}

      {creed && (
        <p className="text-sm text-[var(--color-text-muted)]">{creed}</p>
      )}

      {links.length > 0 && (
        <nav
          aria-label="Footer"
          className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-[0.25em]"
        >
          {links.map((link) => (
            <Link
              key={`${link.href}-${link.label}`}
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noreferrer" : undefined}
              className="text-[var(--color-caption)] transition-colors hover:text-[var(--color-text)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}

      {legal && <p className="mt-6 text-xs text-[var(--color-caption)]">{legal}</p>}
    </footer>
  );
}
