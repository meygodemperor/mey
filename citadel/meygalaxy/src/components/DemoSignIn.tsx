"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import { signInWithPassword } from "@meymatrix/auth/client";
import { DEMO_PASSWORD, DEMO_SEATS, type DemoSeat } from "@/lib/demo-seats";
import { safeNextPath } from "@/lib/auth";

/** One-tap demo sign-in: seeded researcher/reviewer seats, no typing. */
export default function DemoSignIn({ next: nextProp }: { next?: string }) {
  const router = useRouter();
  const search = useSearchParams();
  const next = nextProp ?? safeNextPath(search.get("next"));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enter(seat: DemoSeat) {
    setBusy(seat.slug);
    setError(null);
    try {
      const { error: signInError } = await signInWithPassword(seat.email, DEMO_PASSWORD);
      if (signInError) throw signInError;
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed.");
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {DEMO_SEATS.map((seat) => (
        <MeyButton
          key={seat.slug}
          variant="secondary"
          className="w-full justify-start"
          disabled={busy !== null}
          onClick={() => void enter(seat)}
        >
          {busy === seat.slug ? "Entering…" : `Enter as ${seat.label}`}
        </MeyButton>
      ))}
      {error ? (
        <p role="alert" className="m-0 text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
