"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMeyAuth } from "@meygod/auth";
import { getProfile, grantPwaBonus } from "@/lib/profile";

/** Running as an installed app (standalone) rather than a browser tab. */
function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return displayStandalone || iosStandalone;
}

/**
 * MeyCultSession — global, mounted once in the layout:
 * 1. guards the boon: a signed-in player with no cult is always sent to
 *    /occult/boon from anywhere (except the /occult auth flow itself);
 * 2. claims the PWA install bonus when the app runs standalone.
 */
export default function MeyCultSession() {
  const { user, loading } = useMeyAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;
    let active = true;
    getProfile(user.id).then((p) => {
      if (!active || !p) return;
      if (!p.pwa_bonus && isStandalone()) {
        void grantPwaBonus(user.id);
      }
      if (!p.joined_cult && !pathname.startsWith("/occult")) {
        router.replace("/occult/boon");
      }
    });
    return () => {
      active = false;
    };
  }, [user, loading, pathname, router]);

  return null;
}
