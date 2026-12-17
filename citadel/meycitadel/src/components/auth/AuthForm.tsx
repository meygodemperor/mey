"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signInWithPassword, signUpWithPassword } from "@meymatrix/auth/client";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { safeNextPath } from "@/lib/auth";
import { DEMO_PASSWORD, DEMO_SEATS } from "@/lib/demo-seats";

/**
 * The shared account form — login or signup against the one Supabase
 * project. Signup confirms by email: with confirmation on, the user gets a
 * check-your-inbox notice and returns through `/auth/callback`.
 */
export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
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
        // Hard navigate (sign-in race fix): the browser client writes the
        // session cookies asynchronously — a soft router.push + refresh can
        // race those writes and land on the seat before the proxy sees a
        // session (bounce back to /login). window.location.assign waits for
        // the cookie jar, so the seat proxy sees the session first try.
        // The demo one-tap path below uses the same hard navigation.
        window.location.assign(next);
      } else {
        const redirectTo = window.location.origin + "/auth/callback?next=" + encodeURIComponent(next);
        const { data, error: signUpError } = await signUpWithPassword(email, password, redirectTo);
        if (signUpError) throw signUpError;
        if (data.session) {
          window.location.assign(next);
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

  if (checkInbox) {
    return (
      <div className="rounded border p-6" style={{ background: "var(--mey-surface, #ffffff)", color: "var(--mey-text, #1a0b0b)", borderColor: "var(--mey-line-strong, currentColor)" }}>
        <p className="text-lg font-semibold">Check your inbox.</p>
        <p className="mt-2 text-sm opacity-80">
          We sent a confirmation link to <strong>{email}</strong>. Follow it to finish creating your
          account — then you are in.
        </p>
      </div>
    );
  }

  const other =
    mode === "login"
      ? { href: "/signup?next=" + encodeURIComponent(next), label: "New here? Create an account." }
      : { href: "/login?next=" + encodeURIComponent(next), label: "Have an account? Log in." };

  async function submitDemo(seatEmail: string) {
    setBusy(true);
    setError(null);
    try {
      const { error: signInError } = await signInWithPassword(seatEmail, DEMO_PASSWORD);
      if (signInError) throw signInError;
      window.location.assign(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {/* Plain server-started link: navigates even with no scripts running. */}
      <MeyButton variant="outline" className="w-full" href={"/auth/google?next=" + encodeURIComponent(next)}>
        Continue with Google
      </MeyButton>
      <div className="flex items-center gap-3 text-xs tracking-wide uppercase opacity-60">
        <span aria-hidden className="h-px flex-1 bg-current opacity-30" />
        or continue with email
        <span aria-hidden className="h-px flex-1 bg-current opacity-30" />
      </div>
      <div className="grid gap-1.5">
        <MeyLabel htmlFor="mey-email">Email</MeyLabel>
        <MeyInput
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
        <MeyLabel htmlFor="mey-password">Password</MeyLabel>
        <MeyInput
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
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      ) : urlError ? (
        <p role="alert" className="text-sm font-medium">
          {urlError === "provider"
            ? "The sign-in provider refused the request. Check the provider setup, then try again."
            : urlError === "exchange"
              ? "The provider sent you back but the session could not be completed. Try again — if it persists, the app log has the cause."
              : "That sign-in link is missing or expired. Try again."}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-center gap-4">
        <MeyButton type="submit" size="lg" disabled={busy}>
          {busy ? "One moment…" : mode === "login" ? "Log in" : "Create account"}
        </MeyButton>
        <Link href={other.href} className="text-sm underline underline-offset-4">
          {other.label}
        </Link>
      </div>
      {mode === "login" && (
        <div className="grid gap-2 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
          <p className="text-center font-mono text-[0.68rem] tracking-[0.14em] uppercase opacity-60">
            One-tap demo seats · password {DEMO_PASSWORD}
          </p>
          {DEMO_SEATS.map((s) => (
            <MeyButton
              key={s.slug}
              type="button"
              variant="secondary"
              className="w-full"
              disabled={busy}
              onClick={() => void submitDemo(s.email)}
            >
              Sign in as {s.label}
            </MeyButton>
          ))}
        </div>
      )}
    </form>
  );
}
