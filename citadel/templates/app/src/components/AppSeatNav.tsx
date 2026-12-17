"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";

/**
 * AppSeatNav — the seat-app navbar, ready to mount from the seat AppShell
 * (`scripts/new-app.mjs --seat` wires it into the nav slot).
 *
 * This is a `MeyAxialNav` with `origin="sun"` and the FULL seven-eye row —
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

/** Placeholder targets — replace with this app's seven direction pages. */
export const SEAT_PLACEHOLDER_HREFS: Partial<Record<MeyElement, string>> = {
  sun: "/",
  fire: "/fire",
  air: "/air",
  water: "/water",
  earth: "/earth",
  sky: "/sky",
  abyss: "/abyss",
};

/** Placeholder labels — replace with this app's page names per direction. */
export const SEAT_PLACEHOLDER_LABELS: Partial<Record<MeyElement, string>> = {
  sun: "Sun",
  fire: "Fire",
  air: "Air",
  water: "Water",
  earth: "Earth",
  sky: "Sky",
  abyss: "Abyss",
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
      origin="sun"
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
