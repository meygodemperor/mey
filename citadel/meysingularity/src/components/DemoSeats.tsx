"use client";

/**
 * DemoSeats — one-tap sign-in for the two seeded lab seats
 * (researcher + reviewer). Shown on the login page like
 * MeyVanguard/MeyHeroix/MeyLearn: shared demo password by design.
 */
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import { signInWithPassword } from "@meymatrix/auth/client";
import { DEMO_PASSWORD, DEMO_SEATS } from "@/lib/demo-seats";
import { safeNextPath } from "@/lib/auth";

export default function DemoSeats() {
  const router = useRouter();
  const search = useSearchParams();
  const next = safeNextPath(search.get("next"));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enter(email: string, slug: string) {
    setBusy(slug);
    setError(null);
    try {
      const { error: signInError } = await signInWithPassword(email, DEMO_PASSWORD);
      if (signInError) throw signInError;
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed.");
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-2">
      <p className="font-mono text-[0.72rem] font-semibold tracking-[0.14em] uppercase opacity-60">
        Or step into the lab as
      </p>
      {DEMO_SEATS.map((seat) => (
        <div key={seat.slug} className="grid gap-1">
          <MeyButton
            variant="outline"
            disabled={busy !== null}
            onClick={() => void enter(seat.email, seat.slug)}
          >
            {busy === seat.slug ? "Opening the lab…" : seat.label}
          </MeyButton>
          <p className="text-xs opacity-70">{seat.blurb}</p>
        </div>
      ))}
      {error ? (
        <p className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p>
      ) : null}
    </div>
  );
}
