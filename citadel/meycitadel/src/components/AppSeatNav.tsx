"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { usePathname } from "next/navigation";
import { MeyAxialNav, type MeyElement, type MeyNavLinkProps } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { GUARDED_PREFIXES, SEATS } from "@/lib/site";

/**
 * AppSeatNav — MeyCitadel's axial seat nav (template copy, air-enthroned):
 * the FULL seven-eye row with AIR seated at centre as the resting
 * selection; the active seat swaps to centre as you move. Eyes only —
 * no sign-out, no mode switch, no end-of-row slot; those live in the
 * footer AccountBar. Signed-out, guarded eyes point at login (the
 * proxy enforces regardless).
 */

const HREFS: Partial<Record<MeyElement, string>> = {
  sun: SEATS.sun.href,
  fire: SEATS.fire.href,
  air: SEATS.air.href,
  water: SEATS.water.href,
  earth: SEATS.earth.href,
  sky: SEATS.sky.href,
  abyss: SEATS.abyss.href,
};

const LABELS: Partial<Record<MeyElement, string>> = {
  sun: SEATS.sun.label,
  fire: SEATS.fire.label,
  air: SEATS.air.label,
  water: SEATS.water.label,
  earth: SEATS.earth.label,
  sky: SEATS.sky.label,
  abyss: SEATS.abyss.label,
};

/** Base row with air at the centre slot (sun-base row, sun↔air swapped). */
const AIR_CENTRE_ORDER: MeyElement[] = ["abyss", "earth", "fire", "air", "water", "sun", "sky"];

function SeatNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

export interface AppSeatNavProps {
  /** Framework link component. Defaults to next/link. */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
}

export function AppSeatNav({ LinkComponent = SeatNavLink }: AppSeatNavProps) {
  const pathname = usePathname() ?? "/";
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    const sb = getBrowserClient();
    let mounted = true;
    void sb.auth.getUser().then(({ data }) => {
      if (mounted) setAuthed(Boolean(data.user));
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (mounted) setAuthed(Boolean(session?.user));
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const guarded = new Set<string>(GUARDED_PREFIXES as unknown as string[]);
  const hrefs =
    authed === false
      ? Object.fromEntries(
          Object.entries(HREFS).map(([el, href]) => [
            el,
            href && guarded.has(href) ? `/login?next=${encodeURIComponent(href)}` : href,
          ]),
        )
      : HREFS;

  const activeElement = (Object.entries(HREFS).find(
    ([, href]) => href && (pathname === href || pathname.startsWith(`${href}/`)),
  )?.[0] ?? "air") as MeyElement;

  return (
    <MeyAxialNav
      origin="sun"
      order={AIR_CENTRE_ORDER}
      value={activeElement}
      label="MeyCitadel — seven directions"
      labels={LABELS}
      hrefs={hrefs}
      LinkComponent={LinkComponent}
    />
  );
}
