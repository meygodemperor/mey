"use client";

import { useEffect, useState } from "react";
import { MeyAxialNav, type MeyNavLinkProps } from "@meymatrix/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { NAV_HREFS, NAV_LABELS, NAV_ORDER, isSeatActive, seatForPath } from "@/lib/site";

/** Plain next/link passthrough for the axial bar's link contract. */
function VanguardNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

/**
 * VanguardNav — the action navbar, MeyAvatar's look: seven eyes,
 * display only. The centre item carries the bottom tag plate under
 * its eye; flanks show plain text below theirs. The abyss sword
 * enthrones at centre on home, /sword and the founding documents;
 * each direction page enthrones its own eye. All seven eyes present,
 * always — the row is never subset.
 */
export default function VanguardNav() {
  const pathname = usePathname() ?? "/";
  const seat = seatForPath(pathname);
  const isActive = (href: string) => isSeatActive(href, pathname);
  // Signed-out, the seat eyes carry the prompt (login with return-to)
  // instead of dead links into the gate; the proxy enforces regardless.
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
  const hrefs =
    authed === false
      ? Object.fromEntries(
          Object.entries(NAV_HREFS).map(([el, href]) => [el, href ? `/login?next=${encodeURIComponent(href)}` : href]),
        )
      : NAV_HREFS;

  return (
    <MeyAxialNav
      element="abyss"
      origin="sun"
      order={NAV_ORDER}
      value={seat.element}
      label="MeyVanguard — seven directions"
      labels={NAV_LABELS}
      hrefs={hrefs}
      isActive={isActive}
      LinkComponent={VanguardNavLink}
    />
  );
}
