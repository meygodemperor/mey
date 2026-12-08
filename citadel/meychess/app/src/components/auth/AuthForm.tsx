"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithPassword } from "@meymatrix/auth/client";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { safeNextPath } from "@/lib/auth";

/** The login form — the owner signs in; the archive belongs to the account. */
export default function AuthForm() {
  const router = useRouter();
  const search = useSearchParams();
  const next = safeNextPath(search.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: signInError } = await signInWithPassword(email, password);
      if (signInError) throw signInError;
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-xl gap-4">
      <div className="grid gap-1.5">
        <MeyLabel element="sun" htmlFor="mey-email">
          Email
        </MeyLabel>
        <MeyInput
          element="sun"
          id="mey-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
          placeholder="you@example.com"
        />
      </div>
      <div className="grid gap-1.5">
        <MeyLabel element="sun" htmlFor="mey-password">
          Password
        </MeyLabel>
        <MeyInput
          element="sun"
          id="mey-password"
          type="password"
          autoComplete="current-password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
          placeholder="••••••••"
        />
      </div>
      {error ? (
        <p role="alert" className="rounded border border-ch-line bg-white p-3 text-sm text-ch-accent-ink">
          {error}
        </p>
      ) : null}
      <div className="flex justify-center">
        <MeyButton element="sun" type="submit" size="lg" disabled={busy}>
          {busy ? "One moment…" : "Log in"}
        </MeyButton>
      </div>
    </form>
  );
}
