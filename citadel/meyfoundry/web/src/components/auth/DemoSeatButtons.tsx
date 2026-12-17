"use client";

/**
 * One-tap demo seats on the login page (MeyHero pattern): signs in as
 * the forgemaster or the hero demo account and lands on `next`.
 */
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import { signInWithPassword } from "@meymatrix/auth/client";
import { DEMO_PASSWORD, DEMO_SEATS } from "@/lib/demo-seats";
import { safeNextPath } from "@/lib/auth";

export default function DemoSeatButtons({ next: nextProp }: { next?: string | null } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = nextProp ?? searchParams.get("next");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enter(email: string, slug: string) {
    setBusy(slug);
    setError(null);
    try {
      const { error: signInError } = await signInWithPassword(email, DEMO_PASSWORD);
      if (signInError) throw signInError;
      router.push(safeNextPath(next ?? null));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed.");
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-3">
      <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--mey-text-muted)" }}>
        Demo seats — password {DEMO_PASSWORD}
      </p>
      <div className="flex flex-wrap gap-2">
        {DEMO_SEATS.map((s) => (
          <MeyButton
            key={s.slug}
            type="button"
            variant="outline"
            size="sm"
            disabled={busy !== null}
            onClick={() => void enter(s.email, s.slug)}
          >
            {busy === s.slug ? "Entering…" : s.label}
          </MeyButton>
        ))}
      </div>
      {error ? (
        <p className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p>
      ) : null}
    </div>
  );
}
