"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { MeyGoogleIcon } from "@meymatrix/auth/react";
import { safeNextPath, signInWithPassword, signUpWithPassword } from "@meymatrix/auth/client";

export default function AuthForm({ next }: { next?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result =
      mode === "signup"
        ? await signUpWithPassword(email.trim(), password)
        : await signInWithPassword(email.trim(), password);
    if (result.error) {
      setError(result.error.message);
      setBusy(false);
      return;
    }
    router.push(safeNextPath(next ?? null, "/"));
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <MeyButton
        variant="default"
        className="w-full"
        href={`/auth/google?next=${encodeURIComponent(next ?? "/")}`}
      >
        <MeyGoogleIcon /> Continue with Google
      </MeyButton>
      <p
        className="m-0 text-center text-xs uppercase tracking-[0.2em]"
        style={{ color: "var(--mey-text-muted)" }}
      >
        or continue with email
      </p>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="gw-email">Email</MeyLabel>
        <MeyInput
          id="gw-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="gw-password">Password</MeyLabel>
        <MeyInput
          id="gw-password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••"
        />
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <MeyButton type="submit" disabled={busy}>
        {busy ? "One sec…" : mode === "signup" ? "Create account" : "Log in"}
      </MeyButton>
      <MeyButton
        type="button"
        variant="ghost"
        disabled={busy}
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
      >
        {mode === "signin" ? "New here? Create an account." : "Have an account? Log in."}
      </MeyButton>
    </form>
  );
}
