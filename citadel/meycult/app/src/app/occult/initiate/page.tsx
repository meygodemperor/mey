"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMeyAuth, getMeyBrowserClient } from "@meygod/auth";
import { MeyCultButton, MeyCultTablet } from "@meycult/core";
import SiteShell from "@/components/SiteShell";
import GoogleMark from "@/components/GoogleMark";

const INPUT =
  "w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-text outline-none transition-colors focus:border-accent";

/**
 * /occult/initiate — create the account. Choosing the cult happens next, on
 * /occult/boon. Anyone already signed in is sent straight to the boon.
 */
export default function InitiatePage() {
  const router = useRouter();
  const { user, loading, signInWithGoogle } = useMeyAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) router.replace("/occult/boon");
  }, [user, loading, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    const { data, error: err } = await getMeyBrowserClient().auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name || undefined },
        emailRedirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback?next=/occult/boon`
            : undefined,
      },
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    if (data.session) {
      router.replace("/occult/boon");
    } else {
      setNotice("Check your inbox to confirm your email, then return to claim your boon.");
    }
  }

  return (
    <SiteShell cult="cross">
      <section className="relative z-10 mx-auto w-full max-w-[520px] px-6 pt-10 pb-24 sm:pt-6">
        <MeyCultTablet>
          <div className="text-center">
            <h1
              className="mt-2 text-3xl uppercase tracking-[0.08em] text-white"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Begin the initiation
            </h1>
            <p className="mt-2 text-sm text-text-muted">
              Create your account. Choose your cult next — and claim your starting boon.
            </p>
          </div>

          <button
            type="button"
            onClick={() => signInWithGoogle("/occult/boon")}
            className="meycult-button meycult-button--ghost meycult-button--md mt-6 flex w-full items-center justify-center gap-2"
          >
            <GoogleMark />
            Continue with Google
          </button>

          <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-[0.25em] text-text-muted">
            <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={submit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-left">
              <span className="text-xs uppercase tracking-wider text-text-muted">Display name</span>
              <input value={name} autoComplete="name" onChange={(e) => setName(e.target.value)} className={INPUT} />
            </label>
            <label className="flex flex-col gap-1 text-left">
              <span className="text-xs uppercase tracking-wider text-text-muted">Email</span>
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
            </label>
            <label className="flex flex-col gap-1 text-left">
              <span className="text-xs uppercase tracking-wider text-text-muted">Password</span>
              <input type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT} />
            </label>
            {error && <p className="text-xs text-danger">{error}</p>}
            {notice && <p className="text-xs text-accent">{notice}</p>}
            <MeyCultButton variant="accent" size="md" type="submit" disabled={busy} className="mt-1 w-full">
              {busy ? "Forging your account…" : "Create account"}
            </MeyCultButton>
          </form>

          <p className="mt-4 text-center text-xs text-text-muted">
            Already initiated?{" "}
            <a href="/occult/commence" className="underline hover:text-text">
              Commence
            </a>
            .
          </p>
        </MeyCultTablet>
      </section>
    </SiteShell>
  );
}
