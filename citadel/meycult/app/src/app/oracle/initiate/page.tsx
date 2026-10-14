"use client";

import { useEffect, useState } from "react";
import { useMeyAuth, getMeyBrowserClient } from "@meygod/auth";
import { MeyEye } from "@meygod/core";
import { MEY_CULTS, MeyCultButton, MeyCultCard, MeyCountdown, MeyCryptoName } from "@meycult/core";
import SiteShell from "@/components/SiteShell";
import { getProfile, setJoinedCult, type MeycultProfile } from "@/lib/profile";

type Step = "account" | "cult" | "done";

export default function InitiatePage() {
  const { user, loading, signInWithGoogle } = useMeyAuth();
  const [step, setStep] = useState<Step>("account");
  const [profile, setProfile] = useState<MeycultProfile | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setStep("account");
      return;
    }
    let active = true;
    getProfile(user.id).then((p) => {
      if (!active) return;
      setProfile(p);
      setStep(p?.joined_cult ? "done" : "cult");
    });
    return () => {
      active = false;
    };
  }, [user, loading]);

  return (
    <SiteShell cult="cross">
      <section className="relative z-10 mx-auto w-full max-w-[560px] px-6 pt-10 pb-24 sm:pt-6">
        <div className="mb-8 text-center">
          <p className="text-[11px] uppercase tracking-[0.25em] text-accent" style={{ fontFamily: "var(--font-mono)" }}>
            MeyCross · the operator
          </p>
          <h1 className="mt-2 text-3xl uppercase tracking-[0.08em] text-white" style={{ fontFamily: "var(--font-heading)" }}>
            Begin the initiation
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Register for Early Access. Choose your cult. Claim your starting rite.
          </p>
        </div>

        <div className="mb-6 flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.2em]">
          <StepDot n={1} label="Account" active={step === "account"} done={step !== "account"} />
          <span className="text-text-muted">—</span>
          <StepDot n={2} label="Cult" active={step === "cult"} done={step === "done"} />
          <span className="text-text-muted">—</span>
          <StepDot n={3} label="Rite" active={step === "done"} done={false} />
        </div>

        {step === "account" && <AccountStep onGoogle={() => signInWithGoogle("/oracle/initiate")} />}
        {step === "cult" && user && (
          <CultStep
            onDone={(p) => {
              setProfile(p);
              setStep("done");
            }}
          />
        )}
        {step === "done" && profile && <DoneStep profile={profile} />}
        {step === "done" && !profile && <p className="text-center text-sm text-text-muted">Finishing…</p>}
      </section>
    </SiteShell>
  );
}

function StepDot({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  return (
    <span
      className="flex items-center gap-1.5"
      style={{ color: active ? "var(--color-accent)" : done ? "#7CFC00" : "var(--color-text-muted)" }}
    >
      <span
        className="flex h-5 w-5 items-center justify-center rounded-full border text-[10px]"
        style={{ borderColor: "currentColor" }}
      >
        {done ? "✓" : n}
      </span>
      {label}
    </span>
  );
}

function AccountStep({ onGoogle }: { onGoogle: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
          typeof window !== "undefined" ? `${window.location.origin}/auth/callback?next=/oracle/initiate` : undefined,
      },
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    if (!data.session) {
      setNotice("Check your inbox to confirm your email, then return to choose your cult.");
    }
  }

  return (
    <MeyCultCard variant="depth" className="p-6">
      <button
        type="button"
        onClick={onGoogle}
        className="meycult-button meycult-button--ghost meycult-button--md w-full"
      >
        Continue with Google
      </button>
      <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-[0.25em] text-text-muted">
        <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Display name" value={name} onChange={setName} autoComplete="name" />
        <Field label="Email" value={email} onChange={setEmail} type="email" autoComplete="email" required />
        <Field label="Password" value={password} onChange={setPassword} type="password" autoComplete="new-password" required />
        {error && <p className="text-xs text-danger">{error}</p>}
        {notice && <p className="text-xs text-accent">{notice}</p>}
        <MeyCultButton variant="accent" size="md" type="submit" disabled={busy}>
          {busy ? "Forging your account…" : "Create account"}
        </MeyCultButton>
      </form>
      <p className="mt-4 text-center text-xs text-text-muted">
        Already initiated? <a href="/oracle/commence" className="underline hover:text-text">Commence</a>.
      </p>
    </MeyCultCard>
  );
}

function CultStep({ onDone }: { onDone: (p: MeycultProfile) => void }) {
  const { user } = useMeyAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preferred] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("cult");
  });
  const ordered = preferred
    ? [...MEY_CULTS].sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred))
    : MEY_CULTS;

  async function choose(cultId: string) {
    if (!user) return;
    setBusy(cultId);
    setError(null);
    const err = await setJoinedCult(user.id, cultId);
    if (err) {
      setError(err);
      setBusy(null);
      return;
    }
    const p = await getProfile(user.id);
    setBusy(null);
    if (p) onDone(p);
  }

  return (
    <MeyCultCard variant="depth" className="p-6">
      <h2 className="text-center text-sm uppercase tracking-[0.2em] text-text-muted">Choose your cult</h2>
      <p className="mt-1 text-center text-xs text-text-muted">This is your allegiance. You can change it later.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {ordered.map((c) => {
          const isPreferred = c.id === preferred;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => choose(c.id)}
              disabled={busy !== null}
              className="flex flex-col items-center gap-2 rounded-xl border p-3 transition-transform hover:-translate-y-0.5 disabled:opacity-60"
              style={{
                borderColor: isPreferred ? c.color : `${c.color}55`,
                background: isPreferred ? `${c.color}22` : "rgba(0,0,0,0.3)",
              }}
            >
              <span className="block h-[52px] w-[52px]">
                <MeyEye brand={c.eye} accent={c.color} glow={false} size={52} />
              </span>
              <MeyCryptoName crypto={c.crypto} color={c.color} />
              <span className="text-[10px] uppercase tracking-[0.15em] text-text-muted">{c.primary.label}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-3 text-center text-xs text-danger">{error}</p>}
    </MeyCultCard>
  );
}

function DoneStep({ profile }: { profile: MeycultProfile }) {
  const cult = MEY_CULTS.find((c) => c.id === profile.joined_cult) ?? MEY_CULTS[0];
  return (
    <MeyCultCard variant="depth" className="p-6 text-center">
      <span className="mx-auto block h-[72px] w-[72px]">
        <MeyEye brand={cult.eye} accent={cult.color} glow={cult.color} size={72} />
      </span>
      <p className="mt-3 text-[11px] uppercase tracking-[0.25em]" style={{ color: cult.color, fontFamily: "var(--font-mono)" }}>
        You are initiated
      </p>
      <h2 className="mt-1 text-2xl uppercase tracking-[0.06em] text-white" style={{ fontFamily: "var(--font-heading)" }}>
        {cult.name}
      </h2>

      <div className="mt-5 rounded-xl border border-white/10 bg-black/30 p-4 text-left">
        <p className="text-[10px] uppercase tracking-[0.2em] text-text-muted">Your starting rite</p>
        <ul className="mt-2 flex flex-col gap-1.5 text-sm text-text">
          <li>
            <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
              {profile.bonus_coin_amount}
            </span>{" "}
            {cult.crypto}
          </li>
          <li>
            <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
              {profile.bonus_packs}
            </span>{" "}
            {cult.name} booster packs (3 tarot each)
          </li>
        </ul>
        <p className="mt-2 text-[11px] text-text-muted">Granted when the veil lifts on 23 Oct 2026.</p>
      </div>

      <div className="mt-5">
        <p className="text-[10px] uppercase tracking-[0.25em] text-text-muted" style={{ fontFamily: "var(--font-mono)" }}>
          The Unveil
        </p>
        <div className="mt-3">
          <MeyCountdown />
        </div>
      </div>

      <a href="/" className="meycult-button meycult-button--accent meycult-button--md mt-6 inline-block">
        Return to the cult
      </a>
    </MeyCultCard>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-left">
      <span className="text-xs uppercase tracking-wider text-text-muted">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-text"
      />
    </label>
  );
}
