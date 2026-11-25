"use client";

import type { ComponentType } from "react";
import { MeyAxialNav, type MeyNavLinkProps } from "@meymatrix/ui/nav";
import type { MeyCoreElement } from "@meymatrix/ui/elements";
import { MEY_CULTS } from "../cults";
import { useOwnerTag } from "./MeyOwnerTag";

export interface MeyCultNavProps {
  brand?: unknown;
  motion?: unknown;
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  className?: string;
  /** Current route path (e.g. from the app's `usePathname`). Core stays
   * framework-free, so the app feeds the path in; without it nothing
   * ever renders selected. */
  path?: string;
}

/** The seven cult elements, hrefs and primary labels — the seats the
 * multi-eye nav resolves. Owner-agnostic; the row builder filters it. */
export interface MeyCultNavSeats {
  /** Base row: owner enthroned center, three flanks per side (cult order). */
  order: MeyCoreElement[];
  /** Enthroned center element (the owner's element). */
  value: MeyCoreElement;
  /** Route per element (its cult's primary slug). */
  hrefs: Partial<Record<MeyCoreElement, string>>;
  /** Plate label per element (its cult's primary label). */
  labels: Partial<Record<MeyCoreElement, string>>;
}

/**
 * Build the multi-eye nav seats from the cult canon. The owning cult's eye
 * is enthroned at the center; every other eye flanks the sides, each routing
 * to that cult's primary control. Always 7 seats: the owner plus the other
 * six (the owner is excluded by id, and any cult whose eye already sits
 * enthroned steps aside, so the row never doubles up).
 */
export function meyCultNavSeats(cultId: string | null, owner: string): MeyCultNavSeats {
  const ownerCult = MEY_CULTS.find((c) => c.id === cultId);
  const ownerElement: MeyCoreElement = ownerCult?.element ?? "fire";

  const ordered = MEY_CULTS.filter((c) => c.id !== cultId && c.eye !== owner);
  const left = ordered.slice(0, 3).map((c) => c.element);
  const right = ordered.slice(3).map((c) => c.element);

  const hrefs: Partial<Record<MeyCoreElement, string>> = {};
  const labels: Partial<Record<MeyCoreElement, string>> = {};
  for (const c of MEY_CULTS) {
    hrefs[c.element] = `/${c.primary.slug}`;
    labels[c.element] = c.primary.label;
  }

  return {
    order: [...left, ownerElement, ...right],
    value: ownerElement,
    hrefs,
    labels,
  };
}

/**
 * MeyCultNav — the multi-eye nav, rendered by `@meymatrix/ui`'s
 * MeyAxialNav under the fire voice (which is the MeyCult voice). The
 * owning cult's eye is enthroned at the center; every other eye flanks
 * the sides, each routing to that cult's primary control.
 */
export default function MeyCultNav({ LinkComponent, className, path = "" }: MeyCultNavProps) {
  const { owner, cultId } = useOwnerTag();
  const seats = meyCultNavSeats(cultId, owner);

  // Selected only on a section's own page (and its sub-routes) — the
  // landing never selects.
  const isActive = (href: string) => path === href || path.startsWith(`${href}/`);

  return (
    <MeyAxialNav
      element="fire"
      origin="sun"
      order={seats.order}
      value={seats.value}
      hrefs={seats.hrefs}
      labels={seats.labels}
      activeHref={path}
      isActive={isActive}
      LinkComponent={LinkComponent}
      className={className}
    />
  );
}
