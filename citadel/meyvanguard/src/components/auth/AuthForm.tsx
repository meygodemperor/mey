"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { safeNextPath, signInWithPassword, signUpWithPassword } from "@meymatrix/auth/client";
import { DEMO_PASSWORD, DEMO_SEATS } from "@/lib/demo-seats";

/**
 * The seat form — sign in (or create a hero seat) with password auth.
 * One-tap demo buttons sign in as the seeded heroes. After sign-in we
 * return to `next` (wherever the hero was acting) or home.
 */
export default function AuthForm({ next }: { next?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  async function submit(e: React.FormEvent, override?: { email: string; password: string }) {
    e.preventDefault();
    const mail = (override?.email ?? email).trim();
    const pass = override?.password ?? password;
    setBusy(true);
    setError(null);
    const result =
      mode === "signup" && !override
        ? await signUpWithPassword(mail, pass)
        : await signInWithPassword(mail, pass);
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
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="vg-email">Email</MeyLabel>
        <MeyInput
          id="vg-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nomsa@meyvanguard.demo"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="vg-password">Password</MeyLabel>
        <MeyInput
          id="vg-password"
          type="password"
          autoComplete="current-password"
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
        {busy ? "One sec…" : mode === "signup" ? "Create seat" : "Sign in"}
      </MeyButton>

      <div className="flex flex-col gap-2">
        {DEMO_SEATS.map((s) => (
          <MeyButton
            key={s.slug}
            type="button"
            variant="outline"
            disabled={busy}
            onClick={(e) => {
              setMode("signin");
              void submit(e, { email: s.email, password: DEMO_PASSWORD });
            }}
          >
            Sign in as {s.label} (demo)
          </MeyButton>
        ))}
        <MeyButton
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        >
          {mode === "signin" ? "New hero? Create a seat" : "Already a hero? Sign in"}
        </MeyButton>
      </div>
    </form>
  );
}
