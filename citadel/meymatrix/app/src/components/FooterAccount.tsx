"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getBrowserClient } from "@meymatrix/supabase/client";
import ModeSwitcher from "./ModeSwitcher";
import SignOutButton from "./SignOutButton";

/**
 * Footer account bar — the only home for mode and account controls.
 * The axial nav row stays eyes-only; sign-out and the mode switcher
 * live here, in page/footer surfaces.
 */
export default function FooterAccount() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      const client = getBrowserClient();
      const { data } = await client.auth.getUser();
      if (live) setSignedIn(Boolean(data.user));
    })();
    return () => {
      live = false;
    };
  }, []);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ModeSwitcher />
      {signedIn ? (
        <SignOutButton />
      ) : (
        <Link
          href="/login"
          className="text-sm font-semibold underline underline-offset-4"
          style={{ color: "var(--mey-text)" }}
        >
          Log in
        </Link>
      )}
      <Link
        href="/settings"
        className="text-sm underline underline-offset-4"
        style={{ color: "var(--mey-text-muted)" }}
      >
        Settings
      </Link>
    </div>
  );
}
