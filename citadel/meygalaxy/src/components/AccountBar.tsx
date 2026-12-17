"use client";

import { useEffect, useState } from "react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import ModeSwitcher from "./ModeSwitcher";
import SignOutButton from "./SignOutButton";
import { SITE } from "@/lib/site";

/**
 * Footer account bar — the eyes-only law keeps sign-out and the mode
 * switcher out of the axial nav row; they live here, on every page.
 * Renders nothing signed-in-specific until the session resolves.
 */
export default function AccountBar() {
  const [identity, setIdentity] = useState<{ email: string; name: string; role: string } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const client = getBrowserClient();
      const { data } = await client.auth.getUser();
      if (!data.user || !live) return;
      const { data: profile } = await client
        .from("meygalaxy_profiles")
        .select("display_name,role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (live) {
        setIdentity({
          email: data.user.email ?? "",
          name: (profile?.display_name as string) || data.user.email || "Researcher",
          role: (profile?.role as string) || "researcher",
        });
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  return (
    <footer className="px-6 py-6 text-sm" style={{ color: "var(--mey-text-muted)" }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0">
          {SITE.name} — a Mey enterprise. {SITE.tagline}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <ModeSwitcher />
          {identity ? (
            <>
              <span>
                {identity.name} · {identity.role}
              </span>
              <SignOutButton />
            </>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
