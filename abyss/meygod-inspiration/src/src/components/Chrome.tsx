"use client";

import Link from "next/link";

import { SlidersHorizontal } from "lucide-react";
import { usePathname } from "next/navigation";
import { MeyEye, type EyeVariant } from "@/eye";
import { toEyeMotion, useTheme } from "@/lib/store";
import { TagBox } from "./comic";
import { GLYPH_HREF, GLYPH_META, sequenceForPage, type GlyphId } from "@/lib/spell-registry";

interface SideLink {
  href: string;
  label: string;
  title: string;
  variant: EyeVariant;
}

const LEFT: SideLink[] = [
  { href: "/citadel", label: "Citadel", title: "The Descent — MeyVanguard", variant: "vanguard" },
  { href: "/trials", label: "Trials", title: "The Bedrock — MeyFoundry", variant: "foundry" },
  { href: "/challenge", label: "Challenge", title: "Trial by Fire — MeyCult", variant: "cult" },
];

const RIGHT: SideLink[] = [
  { href: "/saga", label: "Saga", title: "The Tide — MeyHero", variant: "hero" },
  { href: "/meditation", label: "Meditation", title: "The Quartermaster — MeyBuddy", variant: "buddy" },
  { href: "/transcend", label: "Transcend", title: "The Empire Above", variant: "empire" },
];

/** Canon brand fill per variant (SYMBOLISM.md) — center halo + glow. */
const VARIANT_BRANDS: Record<EyeVariant, string> = {
  cult: "#FFE600",
  god: "#ff0606",
  hero: "#0066ff",
  buddy: "#22e06a",
  empire: "#44ffff",
  foundry: "#cc00ff",
  vanguard: "#ff0066",
};

/** Shrine nav: breaching god-eye at center, three statue sigils per flank. */
function SigilLink({ link, home }: { link: SideLink; home: boolean }) {
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  return (
    <Link
      href={home || !link.href.startsWith("#") ? link.href : `/${link.href}`}
      title={link.title}
      className="flex flex-col items-center gap-0.5 px-0.5 transition-transform hover:-translate-y-0.5 sm:px-1"
    >
      <span className="block w-6 sm:w-7">
        <MeyEye
          variant={link.variant}
          fluid
          glow={false}
          motion={eyeMotion}
          label={link.title}
        />
      </span>
      <span className="hidden font-[family-name:var(--font-heading)] text-[11px] font-bold uppercase tracking-[0.12em] text-[#1a0b0b] sm:block">
        {link.label}
      </span>
    </Link>
  );
}

/** The page's full spell — every sigil left to right: MeyGOD, the
 * second, any others (doubles shown twice). Display-only, clearing the
 * selected sigil (below on desktop, above on mobile). Sigils never
 * mute; no names, eyes only. */
function SequenceTag({ glyphs, eyeMotion }: { glyphs: GlyphId[]; eyeMotion: "auto" | "full" | "off" }) {
  if (glyphs.length === 0) return null;
  return (
    <span
      role="img"
      aria-label={`Sequence: ${glyphs.map((g) => GLYPH_META[g].title).join(", ")}`}
      className="absolute bottom-full left-1/2 z-10 -translate-x-1/2 mb-4 sm:bottom-auto sm:top-full sm:mb-0 sm:mt-9"
    >
      <TagBox color="paper" size="sm" className="px-5 py-2">
        <span className="flex items-center gap-3">
          {glyphs.map((g, i) => (
            <span key={`${g}-${i}`} title={GLYPH_META[g].title}>
              <MeyEye variant={GLYPH_META[g].variant} size={20} glow={false} motion={eyeMotion} label={GLYPH_META[g].title} />
            </span>
          ))}
        </span>
      </TagBox>
    </span>
  );
}

export function Navbar() {
  const eyeMotion = toEyeMotion(useTheme((s) => s.motion));
  const pathname = usePathname();
  const home = pathname === "/";
  const heroPage = pathname === "/hero" || pathname.startsWith("/hero/");
  // The page's spell — center + slot swap derive from its second glyph
  // (sun opens every chain; the second rune is the page's own).
  const seq = sequenceForPage(pathname);
  const own = seq.length > 1 ? seq[1] : (seq.length > 0 ? seq[0] : null);
  const activeHref = own ? GLYPH_HREF[own] : undefined;
  // Active direction page: its sigil takes the center, its slot becomes HERO.
  const center: { variant: EyeVariant; label: string } = own
    ? { variant: GLYPH_META[own].variant, label: GLYPH_META[own].title }
    : { variant: "god", label: "MeyGOD" };
  const swap = (links: SideLink[]): SideLink[] =>
    links.map((l) =>
      l.href === activeHref
        ? { href: "/hero", label: "Hero", title: "MeyGOD — Hero", variant: "god" as EyeVariant }
        : l,
    );
  return (
    <>
    {/* Mobile dock fade: subtle comic vignette melting the page into the nav. */}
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
    <header className="fixed bottom-8 left-1/2 top-auto z-50 w-[calc(100%-2rem)] max-w-[1200px] -translate-x-1/2 sm:bottom-auto sm:top-12">
      <nav className="glass flex items-center justify-between rounded-2xl px-3 py-1 sm:px-5">
        <div className="flex flex-1 items-center justify-around">
          {swap(LEFT).map((l) => (
            <SigilLink key={l.href} link={l} home={home} />
          ))}
        </div>
        {/* The sun at center: breaching statue eye, overlapping both edges.
            On a direction page the active sigil takes the center (-> /hero). */}
        <Link href={heroPage ? "/" : "/hero"} className="relative block h-8 w-20 shrink-0 sm:w-[104px]" aria-label={center.label}>
          <span
            className={`nav-sigil absolute left-1/2 top-1/2 block w-full -translate-x-1/2 sm:w-[120px] ${center.variant === "buddy" ? "-translate-y-[57%]" : "-translate-y-1/2"}`}
            style={{ filter: `drop-shadow(0 0 12px ${VARIANT_BRANDS[center.variant]}59)` }}
          >
            <MeyEye
              variant={center.variant}
              fluid
              float={false}
              bodyMotion="still"
              glow={VARIANT_BRANDS[center.variant]}
              sticker={{ width: 6, edgeWidth: 12 }}
              motion={eyeMotion}
              label={center.label}
            />
          </span>
          {seq.length >= 2 && <SequenceTag glyphs={seq} eyeMotion={eyeMotion} />}
        </Link>
        <div className="flex flex-1 items-center justify-around">
          {swap(RIGHT).map((l) => (
            <SigilLink key={l.href} link={l} home={home} />
          ))}
        </div>
      </nav>
    </header>
    </>
  );
}

export function Footer({ onCustomize }: { onCustomize: () => void }) {
  const { accent } = useTheme();
  return (
    <footer className="relative z-10 border-t border-[var(--color-line)] px-6 pb-32 pt-12 text-center sm:pb-12">
      <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={onCustomize}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-white px-4 py-2 text-xs"
        >
          <SlidersHorizontal size={13} /> Customize
        </button>
        <a
            href="#fire"
          className="rounded-full px-5 py-2 text-xs font-semibold text-white"
          style={{ background: accent }}
        >
          Begin the Journey
        </a>
      </div>
      <p className="text-sm text-[var(--color-text-muted)]">
        Die to the old self. Devote yourself to the Imperium. Become.
      </p>
      <p className="mt-2 text-xs text-[var(--color-caption)]">© 2026 MeyGOD — inspiration prototype, frontend only.</p>
    </footer>
  );
}
