"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";

/**
 * AppSeatNav — the seat-app navbar, ready to mount from the seat AppShell
 * (`scripts/new-app.mjs --seat` wires it into the nav slot).
 *
 * This is a `MeyAxialNav` with `origin="lightning"` (the bolt enthroned
 * at centre) and the FULL seven-eye row —
 * never subset the row, never hand-roll a nav bar, and never override the
 * dock positioning with `!important` CSS (the fixed top-bar/bottom-dock
 * posture is MeyAxialNav's own; re-voice it through theme tokens instead).
 *
 * The app fills the `hrefs`/`labels` maps (defaults below are placeholders
 * covering all seven directions). Active state derives from the pathname
 * (prefix match) unless the caller passes `isActive`/`activeHref`; the
 * enthroned centre eye follows the active href's element, overridable via
 * `value`.
 *
 * Eyes only (owner law): the nav row carries the seven eyes and the
 * centre tag plate — NO extra controls. Sign-out/account and mode
 * switchers live in page/footer/settings surfaces (e.g. an account bar
 * in the AppShell footer), never in this row; there is deliberately no
 * end-of-row slot here.
 */

/**
 * MeySuperpower's seven direction pages (full row, never subset).
 * Lightning-origin row: abyss · cross · wheel · LIGHTNING · tree ·
 * shadow · sky (sun/fire/air/water kept mapped for the derived
 * active-value test on either seating).
 */
export const SEAT_PLACEHOLDER_HREFS: Partial<Record<MeyElement, string>> = {
  sun: "/",
  lightning: "/",
  fire: "/dashboard",
  cross: "/dashboard",
  air: "/courses",
  wheel: "/courses",
  water: "/practice",
  shadow: "/practice",
  earth: "/cohort",
  tree: "/cohort",
  sky: "/certificates",
  abyss: "/settings",
};

/** Page names per direction eye. */
export const SEAT_PLACEHOLDER_LABELS: Partial<Record<MeyElement, string>> = {
  sun: "Home",
  lightning: "Home",
  fire: "Learning",
  cross: "Learning",
  air: "Courses",
  wheel: "Courses",
  water: "Drills",
  shadow: "Drills",
  earth: "Cohort",
  tree: "Cohort",
  sky: "Rank",
  abyss: "Settings",
};

function SeatNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

export interface AppSeatNavProps {
  /** Link targets per element (all seven — fill, don't subset). */
  hrefs?: Partial<Record<MeyElement, string>>;
  /** Label overrides per element (all seven). */
  labels?: Partial<Record<MeyElement, string>>;
  /** Controlled selection (enthroned centre). Defaults to the active href. */
  value?: MeyElement | null;
  /** Exact-match active href (ignored when `isActive` is given). */
  activeHref?: string;
  /** Custom active test — wins over `activeHref` and the pathname default. */
  isActive?: (href: string) => boolean;
  /** Accessible label for the nav landmark. */
  label?: string;
  /** Framework link component. Defaults to next/link. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
}

export function AppSeatNav({
  hrefs = SEAT_PLACEHOLDER_HREFS,
  labels = SEAT_PLACEHOLDER_LABELS,
  value,
  activeHref,
  isActive,
  label,
  LinkComponent = SeatNavLink,
}: AppSeatNavProps) {
  const pathname = usePathname() ?? "/";
  const derivedIsActive =
    isActive ??
    (activeHref !== undefined
      ? undefined
      : (href: string) => pathname === href || pathname.startsWith(`${href}/`));
  const testActive = derivedIsActive ?? ((href: string) => href === activeHref);
  const derivedValue =
    value ??
    (Object.entries(hrefs).find(([, href]) => href !== undefined && testActive(href))?.[0] as
      | MeyElement
      | undefined);

  return (
    <MeyAxialNav
      origin="lightning"
      hrefs={hrefs}
      labels={labels}
      value={derivedValue}
      activeHref={activeHref}
      isActive={derivedIsActive}
      label={label}
      LinkComponent={LinkComponent}
    />
  );
}
