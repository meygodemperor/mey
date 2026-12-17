"use client";

/**
 * ApplyForm — the campaign funnel front door (fire seat + landing card).
 * Influencers, celebrities and first-time heroes apply here; applications
 * are real rows. Accepting one (signed-in panel on /campaigns) creates
 * the applicant's hero profile. kind='waitlist' keeps the old front-door
 * "Claim Your Path" promise with no campaign attached.
 */
import { useState } from "react";
import { MeyButton, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { HERO_PATHS } from "@/lib/rank";
import type { CampaignRow, HeroPath } from "@/lib/types";

export default function ApplyForm({
  campaigns,
  fixedCampaignId,
  kind: propKind = "campaign",
  compact = false,
}: {
  campaigns: CampaignRow[];
  fixedCampaignId?: string;
  kind?: "campaign" | "waitlist";
  compact?: boolean;
}) {
  const [campaignId, setCampaignId] = useState(fixedCampaignId ?? campaigns[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [city, setCity] = useState("");
  const [path, setPath] = useState<HeroPath>("Guardian");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "apply",
        kind: propKind,
        campaign_id: propKind === "campaign" ? campaignId : undefined,
        email,
        name,
        handle,
        city,
        path,
        message,
      }),
    }).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) {
      const msg = res ? ((await res.json().catch(() => ({}))) as { error?: string }).error : "network failure";
      setError(msg ?? "Application didn't land — try again.");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="grid justify-items-center gap-2 text-center" role="status">
        <p className="text-lg font-bold" style={{ color: "var(--mey-warning)" }}>
          Application filed ✓
        </p>
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          A founding hero reviews the funnel daily. Acceptance creates your hero profile —
          your power, developed in public, ranked by verified deeds from day one.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={`flex flex-col gap-3 ${compact ? "" : "text-left"}`}>
      {propKind === "campaign" && !fixedCampaignId && (
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="apply-campaign">Campaign</MeyLabel>
          <MeySelect id="apply-campaign" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </MeySelect>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="apply-name">Name {propKind === "waitlist" ? "" : "(stage or legal)"}</MeyLabel>
          <MeyInput id="apply-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Adaeze O." />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="apply-email">Email</MeyLabel>
          <MeyInput
            id="apply-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
      </div>
      {!compact && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <MeyLabel htmlFor="apply-handle">Handle</MeyLabel>
              <MeyInput id="apply-handle" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@yourhero" />
            </div>
            <div className="flex flex-col gap-1.5">
              <MeyLabel htmlFor="apply-city">City</MeyLabel>
              <MeyInput id="apply-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Lagos" />
            </div>
            <div className="flex flex-col gap-1.5">
              <MeyLabel htmlFor="apply-path">Path you are developing</MeyLabel>
              <MeySelect id="apply-path" value={path} onChange={(e) => setPath(e.target.value as HeroPath)}>
                {HERO_PATHS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </MeySelect>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <MeyLabel htmlFor="apply-message">Your pitch — the deeds you'll bring proof for</MeyLabel>
            <MeyTextarea
              id="apply-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="First deed you'd log, the squad you'd join, the neighbourhood you'd patrol…"
            />
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <MeyButton type="submit" disabled={busy} className={compact ? "w-full" : undefined}>
        {busy ? "Filing…" : propKind === "waitlist" ? "Join Waitlist" : "Apply as campaign hero"}
      </MeyButton>
    </form>
  );
}
