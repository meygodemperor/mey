"use client";

import { useState, type FormEvent } from "react";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { HERO_CALLS } from "@/lib/landing";

/**
 * MusterForm — the muster roll: name, email, ward, and (on the Call
 * seat) the Squad you're answering. Writes a real row to
 * `meyvanguard_muster` (RLS insert-only for anon; the roll itself is
 * never publicly readable). On failure it says so honestly and keeps
 * your place in the form.
 */
export default function MusterForm({
  kind,
  title,
  body,
}: {
  kind: "muster" | "squad";
  title: string;
  body: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ward, setWard] = useState("");
  const [squad, setSquad] = useState(HERO_CALLS[0]?.lookingFor ?? "");
  const [busy, setBusy] = useState(false);
  const [sealed, setSealed] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) {
      setError("That email needs an @ — the ledger can't muster a stranger.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const db = getBrowserClient();
      // Insert-only roll (RLS grants anon INSERT, never SELECT): the
      // muster number is a local display flourish, the row is the record.
      const { error: insertError } = await db.from("meyvanguard_muster").insert({
        kind,
        name: name.trim() || null,
        email: email.trim(),
        ward: ward.trim() || null,
        squad: kind === "squad" ? squad || null : null,
      });
      if (insertError) throw insertError;
      const code = `#${1000 + Math.floor(Math.random() * 4000)}`;
      setSealed(code);
      try {
        localStorage.setItem("meyvanguard_muster_email", email.trim());
      } catch {
        /* private mode */
      }
    } catch {
      setError("The roll didn't take — the ledger is unreachable right now. Your place is kept here; try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MeyCard flow className="mx-auto w-full max-w-xl p-6 text-center sm:p-8" data-muster-form>
      <h2 className="text-2xl font-bold" style={{ color: "var(--mey-text)" }}>
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "var(--mey-text-muted)" }}>
        {body}
      </p>
      {sealed ? (
        <div className="mt-6">
          <p className="text-lg font-semibold" style={{ color: "var(--mey-accent2)" }}>
            Your oath is sealed — Muster No. {sealed} ◆
          </p>
          <p className="mt-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Grow the ward: muster a neighbour who builds.
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 text-left">
          {kind === "squad" && (
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="muster-squad">The Squad you&apos;re answering</MeyLabel>
              <MeySelect id="muster-squad" value={squad} onChange={(e) => setSquad(e.target.value)}>
                {HERO_CALLS.map((h) => (
                  <option key={h.name} value={h.lookingFor}>
                    {h.lookingFor} — {h.name}
                  </option>
                ))}
              </MeySelect>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="muster-name">Hero name</MeyLabel>
              <MeyInput
                id="muster-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nomsa D."
                autoComplete="name"
              />
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="muster-ward">Ward / town</MeyLabel>
              <MeyInput
                id="muster-ward"
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                placeholder="Bellville"
                autoComplete="address-level2"
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="muster-email">Email</MeyLabel>
            <div className="flex flex-col gap-2 sm:flex-row">
              <MeyInput
                id="muster-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="flex-1"
              />
              <MeyButton type="submit" size="lg" disabled={busy}>
                {busy ? "Sealing…" : kind === "squad" ? "Raise my hand" : "Muster me"}
              </MeyButton>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>
              {error}
            </p>
          )}
          <p className="text-center text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
            No spam. One call when your ward&apos;s Vigil opens.
          </p>
        </form>
      )}
    </MeyCard>
  );
}
