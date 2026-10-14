"use client";

import type { ComponentType, CSSProperties } from "react";
import {
  MeyShrineNav,
  type MeyShrineSigil,
  type MeySpellGlyph,
  type MeyMotion,
  type MeyEmblem,
} from "@meygod/core";
import type { MeyNavLinkProps } from "@meygod/core";
import { GLYPHS, GLYPH_STROKE } from "@meymatrix/ui/glyph";
import { ELEMENTS } from "@meymatrix/ui/elements";
import { MEY_CULTS } from "../cults";
import { useOwnerTag } from "./MeyOwnerTag";

/**
 * The nav frieze: the twelve mey element glyphs laid side by side as one SVG
 * strip, fed to theme.css via `--mey-frieze-svg` and repeated edge to edge by
 * the shrine-nav pseudo-elements. No nav DOM change — the glyphs are drawn by
 * the existing strips.
 */
const NAV_FRIEZE_SVG = (() => {
  const em = 1000;
  const elements = ELEMENTS.map((e) => e.id);
  const paths = elements
    .map(
      (element, i) =>
        `<g transform="translate(${i * em},0)"><path d="${GLYPHS[element]}" fill="none" stroke="#6b5d00" stroke-width="${GLYPH_STROKE}" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${elements.length * em} ${em}">${paths}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();

export interface MeyCultNavProps {
  motion?: MeyMotion;
  brand?: MeyEmblem;
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  className?: string;
  /** Current route path (e.g. from the app's `usePathname`). Core stays
   * framework-free, so the app feeds the path in; without it nothing
   * ever renders selected. */
  path?: string;
}

/**
 * MeyCultNav — the multi-eye MeyGod-style nav, styled for MeyCult. The
 * owning cult's eye is enthroned at the center (`/` → MeyCult); every
 * other eye flanks the sides, each routing to that cult's primary control.
 * The page spell names the owner.
 *
 * Always 7 icons: 6 flanks + center. The owning cult leaves the flanks —
 * and so does any cult whose eye already sits enthroned at the center
 * (MeyIlluminati shares the cult eye with the MeyCult landing owner, so
 * its Market flank steps aside there; the section CTA still routes there).
 */
export default function MeyCultNav({ motion = "auto", brand = "meycult", LinkComponent, className, path = "" }: MeyCultNavProps) {
  const { owner, title, cultId } = useOwnerTag();
  // The eye's section: the owning cult's primary control. The landing has
  // no cult — its enthroned cult eye still buttons the Bazaar.
  const ownerCult = MEY_CULTS.find((c) => c.id === cultId);
  const centerName = ownerCult?.primary.label ?? "Bazaar";
  // Selected only on that section's own page — the landing never selects.
  const centerSelected =
    !!ownerCult &&
    (path === `/${ownerCult.primary.slug}` ||
      path.startsWith(`/${ownerCult.primary.slug}/`));

  // Exclude the owning cult by id (not by eye — MeyIlluminati shares the
  // cult eye with the MeyCult landing owner), AND any eye already enthroned
  // at the center, so the nav always holds 7 icons, never 8, never a dupe.
  const ordered = MEY_CULTS.filter((c) => c.id !== cultId && c.eye !== owner);
  const left: MeyShrineSigil[] = ordered.slice(0, 3).map((c) => ({
    href: `/${c.primary.slug}`,
    label: c.primary.label,
    title: `${c.name} — ${c.primary.label}`,
    brand: c.eye,
  }));
  const right: MeyShrineSigil[] = ordered.slice(3).map((c) => ({
    href: `/${c.primary.slug}`,
    label: c.primary.label,
    title: `${c.name} — ${c.primary.label}`,
    brand: c.eye,
  }));

  const center: MeyShrineSigil = {
    // The eye buttons its section — including on the landing, where the
    // enthroned cult eye still opens the Bazaar.
    href: `/${ownerCult?.primary.slug ?? "bazaar"}`,
    // Plate names the eye's section (e.g. Bazaar), matching the flank
    // convention — the eye is that section's button.
    label: centerName,
    // Bare name: the brand layer plates it under the eye via
    // `attr(aria-label)` (see theme.css `.meycult-shrinav`), so the label
    // must be plate-short, not a sentence.
    title: centerName,
    brand: owner,
  };
  const sequence: MeySpellGlyph[] = [{ brand: owner, title }];

  return (
    // Frieze feed: the SVG glyph strip rides a CSS var down into the
    // tablet-backing pseudos (see theme.css `.meycult-shrinav`). The span
    // itself is zero-size — the shrine header is fixed, so layout is
    // untouched; the var inherits through.
    <span style={{ "--mey-frieze-svg": NAV_FRIEZE_SVG } as CSSProperties}>
      <MeyShrineNav
        left={left}
        right={right}
        center={center}
        sequence={sequence}
        motion={motion}
        brand={brand ?? "meycult"}
        LinkComponent={LinkComponent}
        // Tablet backing: engraved bronze + glyph friezes (see theme.css
        // `.meycult-shrinav`) — the hook core's header merges via cn().
        // `meycult-center-selected` flips the center plate to its lit skin.
        className={["meycult-shrinav", centerSelected && "meycult-center-selected", className]
          .filter(Boolean)
          .join(" ")}
      />
    </span>
  );
}
