"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithPassword, signInWithGoogle, signUpWithPassword } from "@meymatrix/auth/client";
import { MeyButton } from "@meymatrix/ui/button";
import { MeyInput } from "@meymatrix/ui/input";
import { MeyLabel } from "@meymatrix/ui/label";
import { safeNextPath } from "@/lib/auth";

/**
 * The shared account form — login or signup against the one Supabase
 * project. Signup confirms by email: with confirmation on, the user gets a
 * check-your-inbox notice and returns through `/auth/callback`.
 */
export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const search = useSearchParams();
  const next = safeNextPath(search.get("next"));
  const urlError = search.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkInbox, setCheckInbox] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "login") {
        const { error: signInError } = await signInWithPassword(email, password);
        if (signInError) throw signInError;
        router.push(next);
        router.refresh();
      } else {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
        const { data, error: signUpError } = await signUpWithPassword(email, password, redirectTo);
        if (signUpError) throw signUpError;
        if (data.session) {
          router.push(next);
          router.refresh();
        } else {
          setCheckInbox(true);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function continueWithGoogle() {
    setBusy(true);
    setError(null);
    try {
      const { data, error: oauthError } = await signInWithGoogle(next);
      if (oauthError) throw oauthError;
      if (!data.url) throw new Error("Google sign-in did not return a redirect.");
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  if (checkInbox) {
    return (
      <div className="max-w-xl rounded-md border border-av-line bg-white p-6">
        <p className="av-h3">Check your inbox.</p>
        <p className="av-body">
          We sent a confirmation link to <strong>{email}</strong>. Follow it to finish creating your
          account — then you are in.
        </p>
      </div>
    );
  }

  const other = mode === "login" ? { href: `/signup?next=${encodeURIComponent(next)}`, label: "New here? Create an account." } : { href: `/login?next=${encodeURIComponent(next)}`, label: "Have an account? Log in." };

  return (
    <form onSubmit={onSubmit} className="grid max-w-xl gap-4">
      <MeyButton
        element="sun"
        variant="outline"
        type="button"
        className="w-full"
        disabled={busy}
        onClick={continueWithGoogle}
      >
        Continue with Google
      </MeyButton>
      <div className="flex items-center gap-3 text-xs tracking-wide text-av-ink-faint uppercase">
        <span aria-hidden className="h-px flex-1 bg-av-line" />
        or continue with email
        <span aria-hidden className="h-px flex-1 bg-av-line" />
      </div>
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
          placeholder="you@example.co.za"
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
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
          placeholder="••••••••"
        />
      </div>
      {error ? (
        <p role="alert" className="rounded-md border border-av-line bg-white p-3 text-sm text-av-accent-ink">
          {error}
        </p>
      ) : urlError ? (
        <p role="alert" className="rounded-md border border-av-line bg-white p-3 text-sm text-av-accent-ink">
          {urlError === "provider"
            ? "The sign-in provider refused the request. Check the provider setup, then try again."
            : urlError === "exchange"
              ? "Google sent you back but the session could not be completed. Try again — if it persists, the app log has the cause."
              : "That sign-in link is missing or expired. Try again."}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-center gap-4">
        <MeyButton element="sun" type="submit" size="lg" disabled={busy}>
          {busy ? "One moment…" : mode === "login" ? "Log in" : "Create account"}
        </MeyButton>
        <Link href={other.href} className="av-link">
          {other.label}
        </Link>
      </div>
    </form>
  );
}
