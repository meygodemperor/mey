"use client";

/**
 * AgencyNav — the seven-direction seat nav: MeyAxialNav with FIRE
 * enthroned at centre (explicit order row), each eye linking its seat.
 * Sun=Agency HQ, Fire=Worlds, Air=Call, Water=Quests, Earth=Places,
 * Sky=Market, Abyss=Ledger. Signed-out, the personal Ledger eye points
 * at login (the proxy enforces regardless); mode switch + sign-out ride
 * the end-of-row slot.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { MeyAxialNav, MeyButton, type MeyNavLinkProps } from "@meymatrix/ui";
import type { MeyElement } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { signOut } from "@meymatrix/auth/client";
import { SEATS } from "@/lib/site";
import ModeSwitcher from "./ModeSwitcher";

function AgencyNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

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

/** Guarded seats (proxy list) — signed-out eyes point at login instead. */
const GUARDED = new Set<string>(["/ledger"]);

export function AgencyNav() {
  const router = useRouter();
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

  const hrefs =
    authed === false
      ? Object.fromEntries(
          Object.entries(HREFS).map(([el, href]) => [
            el,
            href && GUARDED.has(href) ? `/login?next=${encodeURIComponent(href)}` : href,
          ]),
        )
      : HREFS;

  const activeElement = (Object.entries(HREFS).find(
    ([, href]) => href && (pathname === href || pathname.startsWith(`${href}/`)),
  )?.[0] ?? "sun") as MeyElement;

  return (
    <MeyAxialNav
      element="fire"
      order={["abyss", "earth", "air", "fire", "sun", "water", "sky"]}
      value={activeElement}
      label="MeyAgency — seven directions"
      labels={LABELS}
      hrefs={hrefs}
      rightSlot={
        <span className="flex items-center gap-2">
          {authed && (
            <MeyButton
              size="sm"
              variant="ghost"
              onClick={async () => {
                await signOut();
                router.push("/");
                router.refresh();
              }}
            >
              Sign out
            </MeyButton>
          )}
          <ModeSwitcher />
        </span>
      }
      LinkComponent={AgencyNavLink}
    />
  );
}
