"use client";

/**
 * HeroAccountBar — account + mode controls OUTSIDE the axial nav row
 * (owner law: the nav carries eyes only). Rendered in the shell footer
 * surface on every page: sign in/out + the Deep/Ice mode switch that
 * used to ride HeroNav's end-of-row slot.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MeyButton } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { signOut } from "@meymatrix/auth/client";
import ModeSwitcher from "./ModeSwitcher";

export default function HeroAccountBar() {
  const router = useRouter();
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

  return (
    <span className="flex flex-wrap items-center justify-center gap-3">
      {authed ? (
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
      ) : (
        <Link
          href="/login"
          className="font-mono text-xs font-bold tracking-[0.12em] uppercase underline underline-offset-4"
          style={{ color: "var(--mey-accent)" }}
        >
          Sign in
        </Link>
      )}
      <ModeSwitcher />
    </span>
  );
}
