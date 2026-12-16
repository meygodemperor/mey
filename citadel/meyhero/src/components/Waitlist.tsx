"use client";

/**
 * Waitlist — "Claim Your Path" beam-rimmed plate. Valid email joins the
 * queue (stable position from the address) with the skip-the-line invite,
 * exactly like the live success state.
 */
import { useState } from "react";
import { MeyButton, MeyCard, MeyInput } from "@meymatrix/ui";
import { queuePosition } from "@/lib/data";

export function Waitlist() {
  const [email, setEmail] = useState("");
  const [position, setPosition] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!value) return;
    setPosition(queuePosition(value));
  };

  const copyInvite = async () => {
    const link = `${window.location.origin}/#waitlist`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <MeyCard className="water-beam mx-auto max-w-xl p-8 text-center">
      <h2 className="mb-2 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>
        Claim Your Path
      </h2>
      <p className="mb-6 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Early access fall 2026. Founding badges for the first heroes.
      </p>
      {position === null ? (
        <form onSubmit={join} className="flex flex-col gap-2 sm:flex-row">
          <MeyInput
            type="email"
            required
            placeholder="you@example.com"
            aria-label="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1"
          />
          <MeyButton type="submit">Join Waitlist</MeyButton>
        </form>
      ) : (
        <div className="grid justify-items-center gap-3">
          <p className="text-lg font-bold" style={{ color: "var(--mey-warning)" }}>
            You&apos;re #{position} in line 🎉
          </p>
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Skip the line: share MeyHero with a friend who does good.
          </p>
          <MeyButton variant="outline" size="sm" onClick={() => void copyInvite()}>
            {copied ? "Copied ✓" : "Copy invite link"}
          </MeyButton>
        </div>
      )}
      <p className="mt-4 text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
        No spam. One email when your path opens.
      </p>
    </MeyCard>
  );
}
