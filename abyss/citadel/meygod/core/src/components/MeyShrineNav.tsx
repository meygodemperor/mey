"use client";

import { useState, useEffect, type ComponentType } from "react";
import { cn } from "../cn";
import { MeyEye, type MeyEyeBrand } from "../eye";
import { EYE_BRANDS as EYE_SPECS } from "../eye/brands";
import { resolveMeyComponent, getBrand, type MeyEmblem } from "../brands";
import { toEyeMotion, type MeyMotion } from "../lib/motion";
import { MeySpellSequence, type MeySpellGlyph } from "./MeySpellSequence";
import type { MeyNavLinkProps } from "./MeyNav";

export interface MeyShrineSigil {
  href: string;
  /** Short uppercase label under the sigil. */
  label: string;
  /** Longer title for tooltips / aria. */
  title?: string;
  /** Which MeyEye sigil geometry / brand to render. */
  brand: MeyEyeBrand;
}

export interface MeyShrineNavProps {
  /** Three sigils flanking the left of the shrine. */
  left: MeyShrineSigil[];
  /** Three sigils flanking the right of the shrine. */
  right: MeyShrineSigil[];
  /** The enthroned center sigil (breaching, stickered, larger). */
  center: MeyShrineSigil;
  /** The page spell — tiny sigils in a MeyTagBox above/below the center. */
  sequence?: MeySpellGlyph[];
  /** Current motion policy from the theme engine. */
  motion?: MeyMotion;
  /** Active brand — resolves implementation overrides. */
  brand?: MeyEmblem;
  /** Die-cut white sticker outline on the center eye. Defaults to the active
   * brand's `eye.sticker` (on for MeyGod), else off. */
  centerSticker?: boolean | { width?: number; edgeWidth?: number; fill?: string; edge?: string };
  /** Framework link (e.g. next/link). Defaults to a plain anchor. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  className?: string;
}

const AnchorLink = ({ href, className, style, children }: MeyNavLinkProps) => (
  <a href={href} className={className} style={style}>
    {children}
  </a>
);

const brandOf = (brand: MeyEyeBrand) => EYE_SPECS[brand].accent;

function MeySigilLink({
  item,
  Link,
  eyeMotion,
}: {
  item: MeyShrineSigil;
  Link: ComponentType<MeyNavLinkProps>;
  eyeMotion: "auto" | "full" | "off";
}) {
  return (
    <Link
      href={item.href}
      className="flex flex-col items-center gap-0.5 px-0.5 transition-transform hover:-translate-y-0.5 sm:px-1"
      style={{ color: "var(--color-text)" }}
    >
      <span className="block w-6 sm:w-7">
        <MeyEye
          brand={item.brand}
          fluid
          glow={false}
          motion={eyeMotion}
          label={item.title ?? item.label}
        />
      </span>
      <span className="hidden font-heading text-[11px] font-bold uppercase tracking-[0.12em] text-text sm:block">
        {item.label}
      </span>
    </Link>
  );
}

/**
 * MeyShrineNav — the meygod-type navbar with sigils.
 *
 * A breaching center eye (enthroned, larger, stickered) flanked by three
 * statue sigils per side, with the page spell in a MeyTagBox. Collapses to a
 * bottom dock on small screens. Framework-agnostic via an injected Link.
 */
export function MeyShrineNav(props: MeyShrineNavProps) {
  const Impl = resolveMeyComponent(props.brand, "MeyShrineNav", MeyShrineNavImpl);
  return <Impl {...props} />;
}

function MeyShrineNavImpl({
  left,
  right,
  center,
  sequence,
  motion = "auto",
  brand,
  centerSticker,
  LinkComponent = AnchorLink,
  className,
}: MeyShrineNavProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const Link = LinkComponent;
  const eyeMotion = toEyeMotion(motion);
  const centerBrand = brandOf(center.brand);
  const seq = mounted ? sequence ?? [] : [];
  // Center sticker: explicit prop > active brand default > off.
  const resolvedCenterSticker = centerSticker ?? (brand ? getBrand(brand).eye?.sticker : undefined) ?? false;

  return (
    <>
      {/* Mobile dock fade: subtle vignette melting the page into the nav. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-44 sm:hidden"
        style={{
          background:
            "linear-gradient(to top, var(--color-bg) 30%, transparent), radial-gradient(rgba(26,11,11,0.10) 1px, transparent 1.2px)",
          backgroundSize: "auto, 9px 9px",
          maskImage: "linear-gradient(to top, black 55%, transparent)",
          WebkitMaskImage: "linear-gradient(to top, black 55%, transparent)",
        }}
      />
      <header
        className={cn(
          "fixed bottom-8 left-1/2 top-auto z-50 w-[calc(100%-2rem)] max-w-[1200px] -translate-x-1/2 sm:bottom-auto sm:top-12",
          className
        )}
        suppressHydrationWarning
      >
        <nav className="glass flex items-center justify-between rounded-2xl px-3 py-1 sm:px-5">
          <div className="flex flex-1 items-center justify-around">
            {left.map((item) => (
              <MeySigilLink key={item.href} item={item} Link={Link} eyeMotion={eyeMotion} />
            ))}
          </div>

          {/* The sun at center: breaching statue eye, overlapping both edges. */}
          <Link
            href={center.href}
            aria-label={center.title ?? center.label}
            className="relative block h-8 w-20 shrink-0 sm:w-[104px]"
          >
            <span
              className="absolute left-1/2 top-1/2 block w-full -translate-x-1/2 -translate-y-1/2 sm:w-[120px]"
              style={{ filter: `drop-shadow(0 0 12px ${centerBrand}59)` }}
            >
              <MeyEye
                brand={center.brand}
                fluid
                float={false}
                bodyMotion="still"
                glow={centerBrand}
                sticker={resolvedCenterSticker}
                motion={eyeMotion}
                label={center.title ?? center.label}
              />
            </span>
            {seq.length >= 2 && (
              <MeySpellSequence
                glyphs={seq}
                motion={motion}
                sticker={resolvedCenterSticker !== false}
                className="absolute bottom-full left-1/2 z-10 mb-4 -translate-x-1/2 sm:bottom-auto sm:top-full sm:mb-0 sm:mt-9"
              />
            )}
          </Link>

          <div className="flex flex-1 items-center justify-around">
            {right.map((item) => (
              <MeySigilLink key={item.href} item={item} Link={Link} eyeMotion={eyeMotion} />
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}
