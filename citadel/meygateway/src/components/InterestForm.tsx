"use client";

import { useState, type FormEvent } from "react";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { ENTERPRISES } from "@/lib/enterprises";
import { AMOUNT_BANDS } from "@/lib/bands";

type FormState =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done" }
  | { kind: "error"; message: string };

/**
 * InterestForm — founding-pool interest signup. Posts one row to
 * `meygateway_interest_signups` (anon insert, no public read). The
 * money itself still moves through the PayPal flow on the Fund page;
 * this records intent so founders can be reached in order.
 */
export function InterestForm({ defaultEnterprise }: { defaultEnterprise?: string }) {
  const [email, setEmail] = useState("");
  const [enterprise, setEnterprise] = useState(defaultEnterprise ?? "");
  const [amountBand, setAmountBand] = useState<string>("100_1000");
  const [note, setNote] = useState("");
  const [state, setState] = useState<FormState>({ kind: "idle" });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setState({ kind: "error", message: "Enter a valid email address." });
      return;
    }
    setState({ kind: "sending" });
    try {
      // Server route (service client): a visitor's existing Mey session
      // cookie would otherwise switch the browser client's role away
      // from anon, which the signups table deliberately does not allow.
      const response = await fetch("/api/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          enterprise: enterprise || null,
          amount_band: amountBand,
          note: note.trim() ? note.trim().slice(0, 1000) : null,
        }),
      });
      if (!response.ok) throw new Error(`interest signup failed: ${response.status}`);
      setState({ kind: "done" });
    } catch {
      setState({
        kind: "error",
        message: "The signup could not be saved. Check your connection and try again.",
      });
    }
  }

  if (state.kind === "done") {
    return (
      <MeyCard className="mx-auto max-w-xl p-8 text-center">
        <p className="gw-kicker justify-center">Registered</p>
        <h2 className="mt-3 font-heading text-2xl font-bold">Your interest is recorded.</h2>
        <p className="mx-auto mt-3 max-w-[46ch] text-sm leading-relaxed text-gw-dim">
          You are on the founding-pool list{enterprise ? ` for ${ENTERPRISES.find((e) => e.element === enterprise)?.name ?? "your enterprise"}` : ""}.
          When funding opens in order, you will be reached at {email.trim()}.
        </p>
      </MeyCard>
    );
  }

  return (
    <MeyCard className="mx-auto max-w-xl p-6 sm:p-8">
      <p className="gw-kicker">Register interest</p>
      <h2 className="mt-3 font-heading text-2xl font-bold">Join the founding pool list.</h2>
      <p className="mt-2 text-sm leading-relaxed text-gw-dim">
        One email, the enterprise eye that called you (or the whole pool), and the band
        you intend to fund at. Nothing is charged here — funding still runs through
        PayPal on this page.
      </p>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="gw-interest-email">Email</MeyLabel>
          <MeyInput
            id="gw-interest-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <MeyLabel htmlFor="gw-interest-enterprise">Enterprise</MeyLabel>
            <MeySelect
              id="gw-interest-enterprise"
              value={enterprise}
              onChange={(e) => setEnterprise(e.target.value)}
            >
              <option value="">Whole pool — all twelve</option>
              {ENTERPRISES.map((entry) => (
                <option key={entry.element} value={entry.element}>
                  {entry.name}
                </option>
              ))}
            </MeySelect>
          </div>
          <div className="flex flex-col gap-1.5">
            <MeyLabel htmlFor="gw-interest-band">Amount band (USD)</MeyLabel>
            <MeySelect
              id="gw-interest-band"
              value={amountBand}
              onChange={(e) => setAmountBand(e.target.value)}
            >
              {AMOUNT_BANDS.map((band) => (
                <option key={band.value} value={band.value}>
                  {band.label}
                </option>
              ))}
            </MeySelect>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="gw-interest-note">Note (optional)</MeyLabel>
          <MeyTextarea
            id="gw-interest-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything the founder should know — a name for the PayPal note, a question, a skill…"
          />
        </div>
        {state.kind === "error" ? (
          <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>
            {state.message}
          </p>
        ) : null}
        <MeyButton type="submit" size="lg" disabled={state.kind === "sending"}>
          {state.kind === "sending" ? "Recording…" : "Register interest →"}
        </MeyButton>
        <p className="m-0 text-[0.72rem] leading-relaxed text-gw-faint">
          Your email is stored only for founding-pool outreach. It is never published.
        </p>
      </form>
    </MeyCard>
  );
}

export default InterestForm;
