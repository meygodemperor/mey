"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { signOut } from "@meymatrix/auth/client";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { MeyButton } from "@meymatrix/ui";

/**
 * AuthBar — who is holding the hammer. Uses the shared Mey account
 * (the same Supabase project as MeyAvatar), so existing logins just work.
 */
export function AuthBar({ onPlayer }: { onPlayer: (name: string) => void }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const client = getBrowserClient();
    client.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user?.email) onPlayer(data.user.email.split("@")[0]);
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user?.email) onPlayer(session.user.email.split("@")[0]);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [onPlayer]);

  async function leave() {
    await signOut();
    setUser(null);
  }

  if (!user) {
    return (
      <div className="gp-panel flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <p className="text-sm text-gp-ash-dim">
          Not signed in — the forge still burns, but runs are kept locally only.
        </p>
        <MeyButton element="fire" variant="outline" size="sm" href="/login">
          Log in
        </MeyButton>
      </div>
    );
  }

  return (
    <div className="gp-panel flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <p className="text-sm text-gp-ash">
        Forging as <strong className="text-gp-gold">{user.email}</strong>
      </p>
      <div className="flex items-center gap-3">
        <Link href="/login" className="text-sm text-gp-ash-dim underline underline-offset-4">
          Account
        </Link>
        <MeyButton element="fire" variant="outline" size="sm" onClick={leave}>
          Sign out
        </MeyButton>
      </div>
    </div>
  );
}

export default AuthBar;
