"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { usePathname } from "next/navigation";
import { MeyAxialNav, type MeyNavLinkProps } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { NAV_HREFS, NAV_LABELS, isSeatActive, seatForPath } from "@/lib/site";

/** Plain next/link passthrough for the axial bar's link contract. */
function SeatNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

/**
 * AppSeatNav — the seat-app navbar: MeyAxialNav with element="wheel"
 * (this app's bound eye, the aperture identity) over the FULL
 * seven-eye sun row. Eyes only (owner law): the row carries the seven
 * eyes and the centre tag plate — NO sign-out or mode controls; those
 * live in the footer account bar. `rightSlot` is never passed.
 * The open page's eye enthrones at centre; the wheel eye is the
 * bound element behind every seat (see LabMandalaTabs, where the
 * Laboratory seats on the wheel eye itself).
 */
export function AppSeatNav({
  LinkComponent = SeatNavLink as ComponentType<MeyNavLinkProps>,
}: { LinkComponent?: ComponentType<MeyNavLinkProps> } = {}) {
  const pathname = usePathname() ?? "/";
  const seat = seatForPath(pathname);
  const isActive = (href: string) => isSeatActive(href, pathname);
  const [authed, setAuthed] = useState<boolean | null>(null);
  useEffect(() => {
    const sb = getBrowserClient();
    let mounted = true;
    void sb.auth.getUser().then(({ data }) => {
      if (mounted) setAuthed(!!data.user);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (mounted) setAuthed(!!session?.user);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  // Signed-out, the seat eyes carry the prompt (login with return-to)
  // instead of dead links into the gate; the proxy enforces regardless.
  // Findings stays a real link — published findings are public.
  const hrefs =
    authed === false
      ? Object.fromEntries(
          Object.entries(NAV_HREFS).map(([el, href]) =>
            href && href !== "/findings" ? [el, `/login?next=${encodeURIComponent(href)}`] : [el, href],
          ),
        )
      : NAV_HREFS;

  return (
    <MeyAxialNav
      element="wheel"
      origin="sun"
      value={seat.element}
      label="MeySingularity — seven directions"
      labels={NAV_LABELS}
      hrefs={hrefs}
      isActive={isActive}
      LinkComponent={LinkComponent}
    />
  );
}
