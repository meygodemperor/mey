import type { Metadata } from "next";
import { loadCandidates, loadIncidents, requireSeatPage } from "@/lib/server-data";
import SeatTabs from "@/components/SeatTabs";

export const metadata: Metadata = {
  title: "Ops — seats",
  description: "MeySaviour Ops seats: triage, GDACS feed, after-action reviews.",
  alternates: { canonical: "/dashboard" },
  robots: { index: false, follow: true },
};

/**
 * The Ops selector page (MeyAvatar seat rule): the expanded mandala
 * owns this screen — pick an eye to route to its seat. Counts sit in
 * the hint line below the fan; the fixed minimized card rides every
 * other seat page.
 */
export default async function DashboardPage() {
  const { client, profile } = await requireSeatPage();
  const [incidents, candidates] = await Promise.all([
    loadIncidents(client),
    loadCandidates(client),
  ]);
  const needsDecision = incidents.filter(
    (i) => i.status === "reported" || i.status === "triaged",
  ).length;
  const pendingCandidates = candidates.filter((c) => c.status === "pending").length;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <SeatTabs />
      <p className="m-0 text-center text-sm opacity-80">
        <strong>
          {profile.display_name || "Seat"} ({profile.role})
        </strong>{" "}
        · pick an eye — triage, GDACS feed, or reviews · {needsDecision} awaiting a decision ·{" "}
        {pendingCandidates} GDACS pending
      </p>
      <div aria-hidden className="h-[34rem]" />
    </main>
  );
}
