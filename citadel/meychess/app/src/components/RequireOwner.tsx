"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";

/**
 * Route guard: the archive belongs to the signed-in owner. Online, a
 * signed-out visit bounces to login with a return path; offline, a cached
 * session lets the mirror serve the page (the mount's offline guard covers
 * the no-session case).
 */
export default function RequireOwner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    getBrowserClient()
      .auth.getSession()
      .then(({ data }) => {
        if (!alive) return;
        if (data.session) setReady(true);
        else
          router.replace(
            `/login?next=${encodeURIComponent(window.location.pathname)}`,
          );
      });
    return () => {
      alive = false;
    };
  }, [router]);

  if (!ready) return <p className="ch-lede px-1 py-10">One moment…</p>;
  return <>{children}</>;
}
