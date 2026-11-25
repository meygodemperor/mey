"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import {
  MeyButton,
  MeyCard,
  MeyInput,
  MeyLabel,
  MeySelect,
  MeyTag,
} from "@meymatrix/ui";
import { MeyPowerEyebrow, MeyPowerFileHead } from "./MeyPowerChrome";
import { CONTACT, HERO_CALL, formatRand } from "@/lib/content";

const PANEL_PAD = { "--card-pad": "1.5rem" } as CSSProperties;

type Track = "kid" | "adult";
type Status = "idle" | "sending" | "sent" | "error";

export function MeyPowerBookingPage() {
  return (
    <section id="book" className="mpp-section">
      <MeyPowerFileHead
        as="h1"
        tab="Hero's Call"
        title="Book a Hero's Call."
        lede="Thirty minutes online. A real conversation about what is going on, what you have tried, and whether coaching is the right fit. For kids, this call is with the parent or guardian."
      />

      <div className="grid gap-6 min-[900px]:grid-cols-[0.8fr_1.2fr] min-[900px]:items-start">
        <aside className="grid content-start gap-4">
          <MeyCard element="lightning" style={PANEL_PAD}>
            <MeyPowerEyebrow>What you are booking</MeyPowerEyebrow>
            <p className="mt-[0.5rem] font-heading text-[clamp(2.5rem,7vw,3.4rem)] font-extrabold leading-[0.9] tracking-[-0.05em]">{formatRand(HERO_CALL.price)}</p>
            <p className="mt-[0.35rem] font-mono text-[0.66rem] tracking-[0.1em] uppercase text-muted-foreground">30 minutes · online · 1:1</p>
            <ul className="mt-4 grid gap-[0.55rem] border-t-[1.5px] border-dashed border-[color-mix(in_srgb,var(--color-foreground)_22%,transparent)] pt-[0.8rem] [&_li::before]:font-mono [&_li::before]:font-semibold [&_li::before]:leading-[1.5] [&_li::before]:text-foreground [&_li::before]:content-['→'] [&_li]:flex [&_li]:gap-2 [&_li]:text-[0.8rem] [&_li]:leading-[1.5] [&_li]:text-muted-foreground">
              <li>Paid upfront, credited toward a package within 7 days.</li>
              <li>For kids, the parent or guardian is the client on the call.</li>
              <li>No card details on this site. Banking details arrive by email.</li>
            </ul>
          </MeyCard>

          <div className="rounded-[0.9rem] border-2 border-foreground bg-muted p-[1.1rem] [&_ol]:mt-[0.7rem] [&_ol]:grid [&_ol]:gap-[0.45rem] [&_ol]:pl-[1.1rem] [&_ol]:list-decimal [&_ol]:text-[0.8rem] [&_ol]:leading-[1.5] [&_ol]:text-muted-foreground">
            <MeyPowerEyebrow>What happens next</MeyPowerEyebrow>
            <ol>
              <li>You send this request.</li>
              <li>I reply {CONTACT.response} with a time, banking details and the video link.</li>
              <li>Your slot is confirmed when the payment reflects.</li>
              <li>We have the call. If we are a fit, the fee comes off your package.</li>
            </ol>
          </div>
        </aside>

        <MeyPowerBookingForm />
      </div>
    </section>
  );
}

function MeyPowerBookingForm() {
  const [track, setTrack] = useState<Track>("kid");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState("");
  const [age, setAge] = useState("");
  const [preferred, setPreferred] = useState("Any of these");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [fee, setFee] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (honeypot.trim()) return;

    if (!name.trim() || !phone.trim() || !email.trim()) {
      setStatus("error");
      setError("Please add your name, phone number and email.");
      return;
    }

    if (!consent) {
      setStatus("error");
      setError("Please confirm that you agree to the privacy notice and coaching terms.");
      return;
    }

    if (!fee) {
      setStatus("error");
      setError("Please confirm that you understand the Hero's Call fee and how confirmation works.");
      return;
    }

    if (track === "kid") {
      const years = Number(childAge);
      if (!childName.trim() || !childAge) {
        setStatus("error");
        setError("Please add your child's first name and age.");
        return;
      }
      if (!Number.isFinite(years) || years < 7 || years > 14) {
        setStatus("error");
        setError("The kids' track is for ages 7–14. If your child is outside that range, email us and we will see what fits.");
        return;
      }
    } else {
      const years = Number(age);
      if (!Number.isFinite(years) || years < 18 || years > 45) {
        setStatus("error");
        setError("The adult track is for ages 18–45. If you are outside that range, email us and we will be honest about whether this fits.");
        return;
      }
    }

    setStatus("sending");
    setError("");

    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track,
          name,
          email,
          phone,
          childName: track === "kid" ? childName : "",
          childAge: track === "kid" ? Number(childAge) : undefined,
          age: track === "adult" ? Number(age) : undefined,
          preferred,
          notes,
          consent,
          fee,
          company: honeypot,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setStatus("sent");
      } else {
        setStatus("error");
        setError(data.error ?? "Could not send the request. Please try again.");
      }
    } catch {
      setStatus("error");
      setError("Could not send the request. Please try again.");
    }
  };

  return (
    <form onSubmit={submit}>
      <MeyCard
        element="lightning"
        style={{ ...PANEL_PAD, boxShadow: "6px 6px 0 var(--primary)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <MeyPowerEyebrow>Request a Hero&apos;s Call</MeyPowerEyebrow>
            <h2 className="mpp-subtitle mt-2">Start with the conversation.</h2>
          </div>
          <MeyTag element="lightning" variant="outline">
            Paid entry · R350
          </MeyTag>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="mpp-field sm:col-span-2">
            <MeyLabel htmlFor="booking-track">Who is this for?</MeyLabel>
            <MeySelect
              element="lightning"
              id="booking-track"
              value={track}
              onChange={(e) => setTrack(e.target.value as Track)}
            >
              <option value="kid">A child (parent/guardian booking)</option>
              <option value="adult">An adult (18–45)</option>
            </MeySelect>
          </div>

          <div className="mpp-field sm:col-span-2">
            <MeyLabel htmlFor="booking-name">
              {track === "kid" ? "Parent / guardian name" : "Your name"}
            </MeyLabel>
            <MeyInput
              element="lightning"
              id="booking-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              placeholder="Your full name"
              required
            />
          </div>

          <div className="mpp-field">
            <MeyLabel htmlFor="booking-email">Email</MeyLabel>
            <MeyInput
              element="lightning"
              id="booking-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="mpp-field">
            <MeyLabel htmlFor="booking-phone">Phone</MeyLabel>
            <MeyInput
              element="lightning"
              id="booking-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              placeholder="082 123 4567"
              required
            />
          </div>

          {track === "kid" ? (
            <>
              <div className="mpp-field">
                <MeyLabel htmlFor="booking-child">Child&apos;s first name</MeyLabel>
                <MeyInput
                  element="lightning"
                  id="booking-child"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="First name"
                  required
                />
              </div>

              <div className="mpp-field">
                <MeyLabel htmlFor="booking-child-age">Child&apos;s age</MeyLabel>
                <MeyInput
                  element="lightning"
                  id="booking-child-age"
                  type="number"
                  min={7}
                  max={14}
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                  placeholder="11"
                  required
                />
              </div>
            </>
          ) : (
            <div className="mpp-field sm:col-span-2">
              <MeyLabel htmlFor="booking-age">Your age</MeyLabel>
              <MeyInput
                element="lightning"
                id="booking-age"
                type="number"
                min={18}
                max={45}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="34"
                required
              />
            </div>
          )}

          <div className="mpp-field sm:col-span-2">
            <MeyLabel htmlFor="booking-preferred">Preferred time</MeyLabel>
            <MeySelect
              element="lightning"
              id="booking-preferred"
              value={preferred}
              onChange={(e) => setPreferred(e.target.value)}
            >
              {[
                "Any of these",
                "Weekday after school (14:30–17:00)",
                "Weekday evening (17:00–19:00)",
                "Saturday morning (09:00–12:00)",
              ].map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </MeySelect>
          </div>

          <div className="mpp-field sm:col-span-2">
            <MeyLabel htmlFor="booking-notes">What should I know? (optional)</MeyLabel>
            <textarea
              id="booking-notes"
              className=""
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                track === "kid"
                  ? "What you are seeing, what you have tried, and anything that would help me understand your child."
                  : "Where you are, what feels flat, and what you want to be different."
              }
            />
          </div>
        </div>

        <label className="mpp-check mt-4">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            required
          />
          <span>
            {track === "kid"
              ? "I am the parent or guardian and I agree to the "
              : "I agree to the "}
            <a href="/privacy" className="underline">
              privacy notice
            </a>{" "}
            and{" "}
            <a href="/terms" className="underline">
              coaching terms
            </a>
            .
          </span>
        </label>

        <label className="mpp-check mt-2">
          <input
            type="checkbox"
            checked={fee}
            onChange={(e) => setFee(e.target.checked)}
            required
          />
          <span>
            I understand the Hero&apos;s Call is {formatRand(HERO_CALL.price)} for 30 minutes online,
            and that the slot is confirmed when payment reflects. The fee is credited toward a
            package booked within 7 days.
          </span>
        </label>

        <div className="hidden" aria-hidden="true">
          <label>
            Company
            <input
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <MeyButton element="lightning" type="submit" size="lg" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Request my Hero's Call"}
          </MeyButton>
          <span className="text-xs text-[var(--muted-foreground)]">
            No payment on this page. I reply {CONTACT.response}.
          </span>
        </div>

        {status === "sent" && (
          <p
            role="status"
            className="mt-4 border-2 border-[var(--border)] bg-[var(--primary)] p-3 text-sm font-semibold text-[var(--primary-foreground)]"
          >
            Request received. Check your email {CONTACT.response} for a time, banking details and
            the video link. Your slot is confirmed when payment reflects.
          </p>
        )}

        {status === "error" && error && (
          <p role="alert" className="mt-4 text-sm text-[var(--destructive)]">
            {error}{" "}
            <a href={`mailto:${CONTACT.email}`} className="underline">
              Email me directly.
            </a>
          </p>
        )}
      </MeyCard>
    </form>
  );
}
