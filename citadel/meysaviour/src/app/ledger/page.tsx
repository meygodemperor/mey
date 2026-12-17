import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { getSeat } from "@/lib/seat";
import {
  deploymentRows,
  ledgerTotals,
  loadDeployments,
  loadDonations,
  loadExpenditures,
  loadFunding,
  loadIncidents,
  loadTeams,
} from "@/lib/server-data";
import { formatDateShort, formatRand } from "@/lib/format";
import { DonationForm, FundingForm, SpendForm } from "@/components/deploy";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { OriginTag } from "@/components/tags";

export const metadata: Metadata = {
  title: "Public aid ledger",
  description: "Every rand traced: donation to deployment funding to field spend. Append-only, reconciled in the open.",
  alternates: { canonical: "/ledger" },
};

export default async function LedgerPage() {
  const client = await createServerSupabaseClient();
  const [incidents, teams, deployments, donations, funding, expenditures, seat] = await Promise.all([
    loadIncidents(client),
    loadTeams(client),
    loadDeployments(client),
    loadDonations(client),
    loadFunding(client),
    loadExpenditures(client),
    getSeat(),
  ]);
  const totals = ledgerTotals(donations, funding, expenditures);
  const rows = deploymentRows(deployments, teams, incidents, funding, expenditures);
  const donationById = new Map(donations.map((d) => [d.id, d]));
  const allocatedByDonation = new Map<string, number>();
  for (const f of funding) {
    allocatedByDonation.set(f.donation_id, (allocatedByDonation.get(f.donation_id) ?? 0) + Number(f.allocated_cents));
  }
  const deploymentLabel = new Map(rows.map((r) => [r.id, `${r.team_name} → ${r.incident_code} (${r.status})`]));
  const isCoordinator = seat?.profile.role === "coordinator";
  const isSeat = Boolean(seat);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <RealtimeRefresh tables={["meysaviour_donations", "meysaviour_deployment_funding", "meysaviour_expenditures"]} />
      <MeyPageHeader
        kicker="Public record · append-only"
        title="The aid ledger"
        description={
          <p>
            Donations are recorded by coordinators under donor aliases when funds land at the
            depot, allocated to deployments, and spent in the field — each entry tied to its
            deployment. MeySaviour moves no money in v1: this ledger is the public record of what
            was received, allocated and spent. Nothing here can be edited or deleted — a
            correction is a new entry. Raised {formatRand(totals.raised_cents)} = funded{" "}
            {formatRand(totals.funded_cents)} + unallocated {formatRand(totals.unallocated_cents)};
            funded − spent {formatRand(totals.spent_cents)} = {formatRand(totals.in_field_cents)} still
            with teams.
          </p>
        }
      />

      <section aria-label="Donations" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Donations in</h2>
        <div className="grid gap-3">
          {donations.map((d) => {
            const allocated = allocatedByDonation.get(d.id) ?? 0;
            return (
              <MeyCard key={d.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="m-0 flex flex-wrap items-center gap-2 font-mono text-xs font-bold tracking-widest">
                    {d.reference} <OriginTag origin={d.origin} />
                  </p>
                  <p className="m-0 text-lg font-bold">{formatRand(d.amount_cents)}</p>
                </div>
                <p className="m-0 mt-1 text-sm opacity-85">
                  {d.donor_label} · {d.method.replace("_", " ")} · {formatDateShort(d.received_at)}
                  {d.note ? ` · ${d.note}` : ""}
                </p>
                <p className="mb-0 mt-1 text-sm">
                  Allocated {formatRand(allocated)} · unallocated {formatRand(d.amount_cents - allocated)}
                </p>
              </MeyCard>
            );
          })}
          {donations.length === 0 ? <p className="m-0 opacity-80">No donations recorded yet.</p> : null}
        </div>
      </section>

      <section aria-label="Deployment funding trace" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Donation → deployment → spend</h2>
        <div className="grid gap-3">
          {rows.map((r) => {
            const allocs = funding.filter((f) => f.deployment_id === r.id);
            const spends = expenditures.filter((e) => e.deployment_id === r.id);
            return (
              <MeyCard key={r.id}>
                <p className="m-0 font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase opacity-70">
                  {r.incident_code} · {r.status}
                </p>
                <h3 className="mb-1 mt-1 text-base font-bold">
                  {r.team_name} — {r.incident_title}
                </h3>
                <p className="m-0 text-sm">
                  Funded <strong>{formatRand(r.funded_cents)}</strong> · spent{" "}
                  <strong>{formatRand(r.spent_cents)}</strong> · with team{" "}
                  <strong>{formatRand(r.funded_cents - r.spent_cents)}</strong>
                </p>
                {allocs.length ? (
                  <ul className="m-0 mt-2 list-none p-0 text-sm opacity-90">
                    {allocs.map((f) => (
                      <li key={f.id}>
                        ← {donationById.get(f.donation_id)?.reference ?? "donation"}{" "}
                        {formatRand(f.allocated_cents)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 mt-2 text-sm opacity-75">No funding allocated yet.</p>
                )}
                {spends.length ? (
                  <ul className="m-0 mt-2 list-none border-t p-0 pt-2 text-sm" style={{ borderColor: "var(--mey-line)" }}>
                    {spends.map((e) => (
                      <li key={e.id} className="flex flex-wrap gap-x-2">
                        <span className="font-mono text-xs">{e.receipt_ref || "—"}</span>
                        <span className="capitalize">{e.category}</span>
                        <span>{formatRand(e.amount_cents)}</span>
                        <span className="opacity-80">{e.description}</span>
                        <span className="opacity-60">{formatDateShort(e.spent_at)}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </MeyCard>
            );
          })}
        </div>
      </section>

      {isCoordinator ? (
        <section aria-label="Record a donation" className="grid gap-4">
          <h2 className="m-0 text-xl font-bold">Record a donation</h2>
          <MeyCard><DonationForm /></MeyCard>
        </section>
      ) : null}

      {isCoordinator ? (
        <section aria-label="Allocate funding" className="grid gap-4">
          <h2 className="m-0 text-xl font-bold">Fund a deployment from a donation</h2>
          <MeyCard>
            <FundingForm
              deployments={rows.map((r) => ({ id: r.id, label: deploymentLabel.get(r.id) ?? r.team_name }))}
              donations={donations}
            />
          </MeyCard>
        </section>
      ) : null}

      {isSeat ? (
        <section aria-label="Record spend" className="grid gap-4">
          <h2 className="m-0 text-xl font-bold">Log field spend</h2>
          <MeyCard>
            <SpendForm deployments={rows.map((r) => ({ id: r.id, label: deploymentLabel.get(r.id) ?? r.team_name }))} />
          </MeyCard>
        </section>
      ) : null}

      {!isSeat ? (
        <p className="m-0 text-sm opacity-75">
          Donations are recorded by coordinators at the depot when funds land — the public record
          above is that recording. MeySaviour moves no money in v1. Teams log their spend from
          their seats.
        </p>
      ) : null}
    </main>
  );
}
