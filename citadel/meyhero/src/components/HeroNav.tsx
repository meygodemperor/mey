"use client";

/**
 * HeroNav — the seven-direction seat nav: MeyAxialNav with water enthroned
 * at centre (explicit order row, the front door's own posture kept), each
 * eye linking its seat. Sun=Hero, Fire=Campaigns, Air=Call, Water=Feed,
 * Earth=Places, Sky=Rankings, Abyss=Archive. Signed-out, the guarded seat
 * eyes carry the login prompt (the proxy enforces regardless).
 *
 * Eyes only (owner law): the axial row carries the seven eyes and the
 * centre tag plate — no sign-out, no mode switch, no rightSlot. Account
 * and mode controls live outside the nav in the footer account bar
 * (`HeroAccountBar`, mounted from AppShell on every page).
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { MeyAxialNav, type MeyNavLinkProps } from "@meymatrix/ui";
import type { MeyElement } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";

function HeroNavLink(props: MeyNavLinkProps) {
  return <Link {...props} />;
}

const HREFS: Partial<Record<MeyElement, string>> = {
  sun: "/hero",
  fire: "/campaigns",
  air: "/call",
  water: "/feed",
  earth: "/places",
  sky: "/rankings",
  abyss: "/archive",
};

const LABELS: Partial<Record<MeyElement, string>> = {
  sun: "Hero",
  fire: "Campaigns",
  air: "Call",
  water: "Feed",
  earth: "Places",
  sky: "Rankings",
  abyss: "Archive",
};

/** Guarded seats (proxy list) — signed-out eyes point at login instead. */
const GUARDED = new Set<string>(["/hero", "/call", "/archive"]);

export function HeroNav() {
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

  return (
    <MeyAxialNav
      element="water"
      order={["abyss", "earth", "fire", "water", "sun", "air", "sky"]}
      value="water"
      label="MeyHero — seven directions"
      labels={LABELS}
      hrefs={hrefs}
      LinkComponent={HeroNavLink}
    />
  );
}
