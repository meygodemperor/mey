"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { safeNextPath, signInWithPassword } from "@meymatrix/auth/client";

export default function AuthForm({ next }: { next?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await signInWithPassword(email.trim(), password);
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    router.push(safeNextPath(next ?? null, "/"));
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="ml-email">Email</MeyLabel>
        <MeyInput
          id="ml-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="learner@meylearn.demo"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="ml-password">Password</MeyLabel>
        <MeyInput
          id="ml-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <MeyButton type="submit" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </MeyButton>
      <MeyButton
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => {
          setEmail("learner@meylearn.demo");
          setPassword("meylearn-demo-11");
        }}
      >
        Fill demo learner
      </MeyButton>
      <MeyButton
        type="button"
        variant="ghost"
        disabled={busy}
        onClick={() => {
          setEmail("mentor@meylearn.demo");
          setPassword("meylearn-demo-22");
        }}
      >
        Fill demo mentor
      </MeyButton>
    </form>
  );
}
