/**
 * AvatarNavV2 — play-around fork of AvatarNav (owner, 2026-12-21): the
 * exact axial nav frame, plus a toolbar that slides out from underneath
 * it (below the top bar on desktop, above the dock on mobile) and a short
 * centre card riding the toolbar's top edge — the current-section
 * indicator (the old top tabs bar's job) living inside the nav instead
 * of floating at the top of every seat page. The mandala bar renders
 * the slug-header card's exact markup here (eye chain, title, arrows)
 * derived from the route, layered between toolbar and nav. Toolbar side slots are
 * deliberately empty for now: this build exists to be messed with.
 * AvatarNav.tsx stays untouched as the reference copy.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MeyActionButton, MeyAxialNav, MeyEye, type MeyElement, type MeyGatewayElement, type MeyNavLinkProps } from "@meymatrix/ui";
import { SEATS } from "@/lib/site";
import { MANIFEST_STAGE_TABS, topLevelNeighbors } from "@/components/seat/SeatTabs";

/** The AI page — opened by tapping the enthroned sun again on `/transcend`. */
const AI_HREF = "/ai";

/**
 * Nav link wrapper: every item is a plain `next/link`, except the sun
 * while the Transcend board itself is open — a second tap there is the
 * gesture that opens the AI page instead of re-navigating to the same seat.
 * (Copied verbatim from AvatarNav.)
 */
function AvatarNavLink(props: MeyNavLinkProps) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const isSunSecondTap = props.href === SEATS.sun.href && pathname === SEATS.sun.href;
  return (
    <Link
      {...props}
      onClick={(event) => {
        props.onClick?.();
        if (isSunSecondTap && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          router.push(AI_HREF);
        }
      }}
    />
  );
}

/** Seat href → enthroned element. Off-seat paths leave it undefined (sun). */
const SEAT_ELEMENT: Record<string, MeyElement> = {
  [SEATS.sun.href]: "sun",
  [SEATS.sky.href]: "sky",
  [SEATS.abyss.href]: "abyss",
  [SEATS.earth.href]: "earth",
  [SEATS.water.href]: "water",
  [SEATS.air.href]: "air",
};

interface NavSection {
  href: string;
  element: MeyGatewayElement;
  label: string;
  tabs: Array<{ element: MeyGatewayElement; label: string; href: string }>;
}

/** Section tab sets mirroring SeatTabs/EnlightenTabs — the mandala bar's
 * eye chain derives from these so it matches each page's slug header. */
const SECTIONS: NavSection[] = [
  {
    href: "/enlighten", element: "sky", label: "Enlighten",
    tabs: [
      { element: "water", label: "Journal", href: "/enlighten/journal" },
      { element: "sky", label: "Mandala", href: "/enlighten/mandala" },
    ],
  },
  {
    href: "/citadel", element: "air", label: "Citadel",
    tabs: [
      { element: "abyss", label: "History", href: "/citadel/history" },
      { element: "air", label: "Calendar", href: "/citadel/calendar" },
    ],
  },
  { href: "/quests", element: "water", label: "Quests", tabs: [{ element: "water", label: "Quests", href: "/quests/quests" }] },
  { href: "/manifest", element: "earth", label: "Manifest", tabs: [...MANIFEST_STAGE_TABS] },
  {
    href: "/evolve", element: "abyss", label: "Evolve",
    tabs: [
      { element: "earth", label: "Tools", href: "/evolve/tools" },
      { element: "sun", label: "Skills", href: "/evolve/skills" },
    ],
  },
];

/** Slug-header titles that differ from their tab label. */
const SLUG_TITLE_OVERRIDES: Record<string, string> = {
  "/manifest/manifest": "Manifest",
};

export default function AvatarNavV2() {
  const pathname = usePathname() ?? "/";
  /* Mobile-only toolbar expansion (owner): the centre chevron grows the
   * toolbar so each action takes its own row with its text back. */
  const [toolbarExpanded, setToolbarExpanded] = useState(false);
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const selected = Object.entries(SEAT_ELEMENT).find(
    ([href]) => pathname === href || pathname.startsWith(`${href}/`),
  )?.[1];

  /* Mandala bar derivation — the replica of the page's slug header:
   * front doors get the single section eye + top-level neighbours;
   * sub-pages get section+tab eye chain + ring neighbours within the
   * section's tabs (none when the section has a single tab). Sections
   * without a slug header (Transcend & co) render no bar, as before. */
  const section = SECTIONS.find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
  const matchedTab = section?.tabs.find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))
    // Journal entry/edit/new routes live under /enlighten/<id>, not under
    // the Journal tab's href — they still belong to the Journal slug bar.
    ?? (section?.href === "/enlighten" && pathname !== "/enlighten" ? section.tabs[0] : undefined);
  const isFrontDoor = section != null && pathname === section.href;
  const barTitle = !section ? null
    : isFrontDoor ? section.label
    : matchedTab ? (SLUG_TITLE_OVERRIDES[matchedTab.href] ?? matchedTab.label)
    : section.label;
  const barEyes = !section ? []
    : isFrontDoor || !matchedTab
      ? [{ element: section.element, label: section.label, href: section.href }]
      : [
          { element: section.element, label: section.label, href: section.href },
          { element: matchedTab.element, label: matchedTab.label, href: matchedTab.href },
        ];
  const barCenterHref = section ? (isFrontDoor ? "/transcend" : section.href) : "/transcend";
  const ringIndex = section && matchedTab ? section.tabs.findIndex((t) => t.href === matchedTab.href) : -1;
  const barPrev = !section ? undefined
    : isFrontDoor ? topLevelNeighbors(section.href).prev
    : ringIndex >= 0 && section.tabs.length > 1 ? section.tabs[(ringIndex - 1 + section.tabs.length) % section.tabs.length]
    : undefined;
  const barNext = !section ? undefined
    : isFrontDoor ? topLevelNeighbors(section.href).next
    : ringIndex >= 0 && section.tabs.length > 1 ? section.tabs[(ringIndex + 1) % section.tabs.length]
    : undefined;

  /* Presence + animation state. The two bars are independent: the
   * toolbar slides out only while a page has actions portaled into its
   * slots; the mandala bar only on sections that have a slug bar. Each
   * tweens out of / back into the nav frame on its own (CSS classes). */
  const hasBar = section != null && barTitle != null;
  /* Expand rule (owner): the chevron only exists when some side stacks
   * two or more buttons. With no expand button, buttons always carry
   * their text; with one, they're icon-only until expanded. */
  const [sideCounts, setSideCounts] = useState({ left: 0, right: 0 });
  useEffect(() => {
    const slots = [...document.querySelectorAll("[data-avatar-nav-toolbar-slot]")];
    const check = () =>
      setSideCounts({
        left: slots.find((s) => s.getAttribute("data-avatar-nav-toolbar-slot") === "left")?.childElementCount ?? 0,
        right: slots.find((s) => s.getAttribute("data-avatar-nav-toolbar-slot") === "right")?.childElementCount ?? 0,
      });
    check();
    const mo = new MutationObserver(check);
    slots.forEach((s) => mo.observe(s, { childList: true }));
    return () => mo.disconnect();
  }, []);
  const hasActions = sideCounts.left + sideCounts.right > 0;
  const hasExpand = sideCounts.left >= 2 || sideCounts.right >= 2;
  /* Staggered entrance (owner): on page load the toolbar slides out
   * first, then the expand frame peeks out after it; on the way out
   * both retract together. Frame stays mounted (sunk + faded while
   * closed) so both tweens play through the transition. */
  const [frameOpen, setFrameOpen] = useState(false);
  useEffect(() => {
    if (hasExpand) {
      const t = setTimeout(() => setFrameOpen(true), 300);
      return () => clearTimeout(t);
    }
    setFrameOpen(false);
  }, [hasExpand]);
  /* The expand frame rides the toolbar's top edge: it sits behind the
   * bar (sibling, z-0) peeking above it, and follows the top edge as
   * the bar grows/shrinks (expanded tween, closed retract). */
  const toolbarRef = useRef<HTMLDivElement>(null);
  const expandRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const tb = toolbarRef.current;
    const ex = expandRef.current;
    if (!tb || !ex) return;
    const place = () => {
      /* Layout position, not the transformed rect: the bar slides via
       * transform when it opens/closes, and the frame must track its
       * layout top edge, not the mid-flight painted position. */
      ex.style.bottom = `${Math.max(0, window.innerHeight - tb.offsetTop - 12)}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(tb);
    return () => ro.disconnect();
  }, [hasActions, toolbarExpanded]);
  const lastBar = useRef({ title: barTitle, eyes: barEyes, centerHref: barCenterHref, prev: barPrev, next: barNext });
  useEffect(() => {
    if (hasBar) lastBar.current = { title: barTitle, eyes: barEyes, centerHref: barCenterHref, prev: barPrev, next: barNext };
  });
  const [barMounted, setBarMounted] = useState(hasBar);
  const [barOpen, setBarOpen] = useState(false);
  useEffect(() => {
    if (hasBar) {
      setBarMounted(true);
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setBarOpen(true)));
      return () => cancelAnimationFrame(raf);
    }
    setBarOpen(false);
    const t = setTimeout(() => setBarMounted(false), 500);
    return () => clearTimeout(t);
  }, [hasBar]);
  const bar = hasBar
    ? { title: barTitle, eyes: barEyes, centerHref: barCenterHref, prev: barPrev, next: barNext }
    : lastBar.current;
  /* Entrance-tween guard (owner): while the mandala bar / toolbar slide
   * in from behind the nav frame, the nav seats stay inert so their
   * boxes can't swallow clicks aimed at the travelling buttons. */
  const [settling, setSettling] = useState(false);
  useEffect(() => {
    if (!barOpen && !hasActions) return;
    setSettling(true);
    const t = setTimeout(() => setSettling(false), 600);
    return () => clearTimeout(t);
  }, [barOpen, hasActions]);
  /* Mobile only (owner): journal entry/edit pages get no mandala bar —
   * only the journal shelf (all cards) shows it. Desktop unchanged. */
  const seg = pathname.split("/").filter(Boolean);
  const hideMobileBar =
    seg[0] === "enlighten" && seg.length >= 2 && seg[1] !== "journal" && seg[1] !== "mandala";

  return (
    <div className={`avatar-nav-v2${settling ? " avatar-nav-v2--settling" : ""}`}>
      <div className="avatar-nav-v2__nav">
        <MeyAxialNav
          element="sun"
          origin="sun"
          value={selected}
          label="MeyAvatar"
          labels={{ sun: SEATS.sun.label, sky: SEATS.sky.label, abyss: SEATS.abyss.label, earth: SEATS.earth.label, water: SEATS.water.label, air: SEATS.air.label, fire: "Survey" }}
          hrefs={{ sun: SEATS.sun.href, sky: SEATS.sky.href, abyss: SEATS.abyss.href, earth: SEATS.earth.href, water: SEATS.water.href, air: SEATS.air.href }}
          isActive={isActive}
          LinkComponent={AvatarNavLink}
        />
      </div>
      <button
        ref={expandRef}
        type="button"
        className={`avatar-nav-v2__expand${frameOpen ? "" : " avatar-nav-v2__expand--closed"}`}
        disabled={!frameOpen}
        aria-expanded={toolbarExpanded}
        aria-label={toolbarExpanded ? "Collapse toolbar" : "Expand toolbar"}
        onClick={() => setToolbarExpanded((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 15l7-7 7 7" />
        </svg>
      </button>
      <div
        ref={toolbarRef}
        className={`avatar-nav-v2__toolbar${hasActions ? "" : " avatar-nav-v2__toolbar--closed"}${toolbarExpanded ? " avatar-nav-v2__toolbar--expanded" : ""}${!hasExpand ? " avatar-nav-v2__toolbar--no-expand" : ""}`}
        aria-label="Nav tools"
      >
        <div className="avatar-nav-v2__clip">
          <span className="avatar-nav-v2__slot avatar-nav-v2__slot--left" data-avatar-nav-toolbar-slot="left" />
          <span className="avatar-nav-v2__slot avatar-nav-v2__slot--right" data-avatar-nav-toolbar-slot="right" />
        </div>
      </div>
      {barMounted && bar.title && (
        <div className={`avatar-nav-v2__card${barOpen ? "" : " avatar-nav-v2__card--closed"}${hideMobileBar ? " avatar-nav-v2__card--hidden-mobile" : ""}`}>
          {/* Exact slug-header card markup (SeatSlugHeader), gradient
              background like the toolbar/nav instead of flat white. */}
          <div
            className="inline-flex items-center gap-4 rounded-2xl border-2 border-av-ink bg-white px-3 shadow-[4px_4px_0_#1a0b0b]"
            style={{
              height: "7.25rem",
              boxSizing: "border-box",
              background: "var(--mey-nav-bg, linear-gradient(180deg, #ffffff 0%, #fbeee2 100%))",
            }}
          >
            <MeyActionButton
              element="sun"
              color="sun"
              icon="arrowLeft"
              label={bar.prev ? `Previous: ${bar.prev.label}` : "Previous"}
              size="sm"
              disabled={!bar.prev}
              style={!bar.prev ? { opacity: 0.45 } : undefined}
              href={bar.prev?.href}
            />
            <div
              className="avatar-nav-v2__card-col flex flex-col items-center gap-[2px]"
              style={{ alignSelf: "stretch", justifyContent: "flex-start", paddingTop: "36px", paddingBottom: "7px" }}
            >
              <div className="flex items-center gap-3">
                {bar.eyes.map((eye, i) => {
                  const isOwn = i === bar.eyes.length - 1;
                  return (
                    <Link
                      key={`${eye.href}-${i}`}
                      href={isOwn ? bar.centerHref : eye.href}
                      aria-label={isOwn ? `${eye.label} — back to the mandala` : eye.label}
                      title={eye.label}
                      className="block h-11 w-11"
                    >
                      <MeyEye element={eye.element} fluid crop centerPupil label="" />
                    </Link>
                  );
                })}
              </div>
              <Link
                href={bar.centerHref}
                aria-label={`${bar.title} — back to the mandala`}
                className="font-heading text-[1.5rem] leading-[1.1] font-bold text-av-ink"
              >
                {bar.title}
              </Link>
            </div>
            <MeyActionButton
              element="sun"
              color="sun"
              icon="arrowRight"
              label={bar.next ? `Next: ${bar.next.label}` : "Next"}
              size="sm"
              disabled={!bar.next}
              style={!bar.next ? { opacity: 0.45 } : undefined}
              href={bar.next?.href}
            />
          </div>
        </div>
      )}
    </div>
  );
}
