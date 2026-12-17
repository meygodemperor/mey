"use client";

/**
 * Waitlist — "Claim Your Path" beam-rimmed plate, now the real campaign
 * funnel's front door: the application lands as a row (kind='waitlist')
 * and acceptance creates the hero profile. Same plate, same promise,
 * real machinery underneath.
 */
import { MeyCard } from "@meymatrix/ui";
import type { CampaignRow } from "@/lib/types";
import ApplyForm from "./ApplyForm";

export function Waitlist({ campaigns }: { campaigns: CampaignRow[] }) {
  return (
    <MeyCard className="water-beam mx-auto max-w-xl p-8 text-center">
      <h2 className="mb-2 text-2xl font-bold" style={{ color: "var(--mey-text)" }}>
        Claim Your Path
      </h2>
      <p className="mb-6 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Early access fall 2026. Founding badges for the first heroes — powers are developed
        here, by anyone willing to do the deed and bring proof.
      </p>
      <ApplyForm campaigns={campaigns} kind="waitlist" compact />
      <p className="mt-4 text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
        No spam. One email when your path opens.
      </p>
    </MeyCard>
  );
}
