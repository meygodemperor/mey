"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";

/**
 * SeatStatus — who is acting in this browser: a sign-in link when
 * signed out, the hero's name + sign-out when seated. Browsing stays
 * public; this is the door to acting (votes, signups, progress).
 */
export default function SeatStatus() {
  const router = useRouter();
  const [heroName, setHeroName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getBrowserClient();
    let mounted = true;
    async function load() {
      const { data } = await sb.auth.getUser();
      if (!data.user || !mounted) {
        if (mounted) setLoading(false);
        return;
      }
      const { data: hero } = await sb
        .from("meyvanguard_heroes")
        .select("name")
        .eq("user_id", data.user.id)
        .maybeSingle();
      if (mounted) {
        setHeroName(hero?.name ?? data.user.email?.split("@")[0] ?? "Hero");
        setLoading(false);
      }
    }
    void load();
    const { data: sub } = sb.auth.onAuthStateChange(() => {
      void load();
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (loading) return null;

  if (!heroName) {
    return (
      <Link
        href="/login"
        className="font-mono text-[11px] uppercase tracking-[0.2em] transition hover:opacity-100"
        style={{ color: "var(--mey-text-muted)" }}
      >
        Sign in
      </Link>
    );
  }
  return (
    <span className="flex items-center gap-3">
      <span className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-accent2)" }}>
        {heroName}
      </span>
      <button
        type="button"
        className="font-mono text-[11px] uppercase tracking-[0.2em] underline-offset-4 transition hover:underline"
        style={{ color: "var(--mey-text-muted)" }}
        onClick={async () => {
          await getBrowserClient().auth.signOut();
          setHeroName(null);
          router.refresh();
        }}
      >
        Sign out
      </button>
    </span>
  );
}
