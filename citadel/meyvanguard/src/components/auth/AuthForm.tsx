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
const PROFILE_KEY = "meyvanguard_signup_profile";

export default function AuthForm({ next }: { next?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [birthYear, setBirthYear] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [suburb, setSuburb] = useState("");
  const [acceptCore, setAcceptCore] = useState(false);

  async function submit(e: React.FormEvent, override?: { email: string; password: string }) {
    e.preventDefault();
    const mail = (override?.email ?? email).trim();
    const pass = override?.password ?? password;
    setBusy(true);
    setError(null);
    if (mode === "signup" && !override) {
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({
          birthYear: birthYear ? Number(birthYear) : null,
          province, city, suburb,
        }));
      } catch { /* private mode — the Sword account form captures it later */ }
    }
    const result =
      mode === "signup" && !override
        ? await signUpWithPassword(mail, pass)
        : await signInWithPassword(mail, pass);
    if (result.error) {
      setError(result.error.message);
      setBusy(false);
      return;
    }
    // Complete the profile (birth year + place) when a session exists;
    // otherwise the stash retries on the next successful sign-in.
    try {
      const stash = localStorage.getItem(PROFILE_KEY);
      if (stash) {
        const parsed = JSON.parse(stash) as Record<string, unknown>;
        const res = await fetch("/api/account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "complete-profile", ...parsed }),
        });
        if (res.ok) localStorage.removeItem(PROFILE_KEY);
      }
    } catch { /* best effort — Sword account form captures it too */ }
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
      {mode === "signup" && (
        <>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="vg-birthyear">Birth year (year only — shapes your vote weight; shown as a band)</MeyLabel>
            <MeyInput
              id="vg-birthyear" type="number" min={1900} max={2100} inputMode="numeric"
              value={birthYear} onChange={(e) => setBirthYear(e.target.value)}
              placeholder="1995" autoComplete="bday-year"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="vg-province">Province</MeyLabel>
              <MeyInput id="vg-province" value={province} onChange={(e) => setProvince(e.target.value)} placeholder="Western Cape" autoComplete="address-level1" />
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="vg-city">City</MeyLabel>
              <MeyInput id="vg-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Cape Town" autoComplete="address-level2" />
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="vg-suburb">Suburb</MeyLabel>
              <MeyInput id="vg-suburb" value={suburb} onChange={(e) => setSuburb(e.target.value)} placeholder="Observatory" />
            </div>
          </div>
          <label className="flex items-start gap-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            <input type="checkbox" checked={acceptCore} onChange={(e) => setAcceptCore(e.target.checked)} className="mt-1" />
            <span>
              I accept the <a href="/constitution" className="underline underline-offset-4">constitution core</a> —
              authority held in trust, the open ledger, power to the lowest. No oath, just this.
            </span>
          </label>
        </>
      )}
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <MeyButton type="submit" disabled={busy || (mode === "signup" && !acceptCore)}>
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
