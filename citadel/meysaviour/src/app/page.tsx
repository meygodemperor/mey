import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import {
  deploymentRows,
  incidentCoverage,
  ledgerTotals,
  loadDeployments,
  loadDonations,
  loadExpenditures,
  loadFunding,
  loadIncidents,
  loadShelters,
  loadTeams,
} from "@/lib/server-data";
import { formatDateShort, formatNumber, formatRand } from "@/lib/format";
import { OriginTag, StatusTag } from "@/components/tags";

export const metadata: Metadata = {
  title: "MeySaviour — superhero disaster aid",
  description:
    "Disasters do not wait for the paperwork. MeySaviour triages incidents in the open, deploys response teams from a public board, and traces every rand from donation to spend.",
  alternates: { canonical: "/" },
};

export default async function Home() {
  const client = await createServerSupabaseClient();
  const [incidents, teams, deployments, donations, funding, expenditures, shelters] = await Promise.all([
    loadIncidents(client),
    loadTeams(client),
    loadDeployments(client),
    loadDonations(client),
    loadFunding(client),
    loadExpenditures(client),
    loadShelters(client),
  ]);
  const totals = ledgerTotals(donations, funding, expenditures);
  const rows = deploymentRows(deployments, teams, incidents, funding, expenditures);
  const liveRows = rows.filter((r) => r.status === "enroute" || r.status === "onsite");
  const openIncidents = incidents.filter(
    (i) => i.status === "reported" || i.status === "triaged" || i.status === "active",
  );
  const bedsUsed = shelters.reduce((s, x) => s + x.occupied_beds, 0);
  const bedsTotal = shelters.reduce((s, x) => s + x.capacity_beds, 0);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <MeyPageHeader
        kicker="Resilience · Superhero Disaster Aid"
        title="Relief is the proof. The ledger is the record."
        description={
          <p>
            MeySaviour is the fund that arrives when the ground opens: rescue teams, shelter, clean
            water and medicine — deployed from a public board and recorded on an open ledger, so the
            only thing a donor has to trust is the record. Funds are recorded by coordinators when
            they land at the depot; MeySaviour moves no money in v1.
          </p>
        }
      />
      <div className="flex flex-wrap gap-3">
        <MeyButton href="/report">Report an incident</MeyButton>
        <MeyButton variant="outline" href="/ledger">Read the public ledger</MeyButton>
        <MeyButton variant="ghost" href="/incidents">Incident board</MeyButton>
      </div>

      <section aria-label="Fund position" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Raised", formatRand(totals.raised_cents), `${donations.length} donations on record`],
          ["Funded to deployments", formatRand(totals.funded_cents), "allocated by coordinators"],
          ["Spent in the field", formatRand(totals.spent_cents), "recorded by teams"],
          ["Held unallocated", formatRand(totals.unallocated_cents), "ready for the next call"],
        ].map(([label, value, sub]) => (
          <MeyCard key={label}>
            <p className="m-0 font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase opacity-70">{label}</p>
            <p className="mb-0 mt-2 text-2xl font-bold">{value}</p>
            <p className="mb-0 mt-1 text-sm opacity-75">{sub}</p>
          </MeyCard>
        ))}
      </section>

      <section aria-label="Open incidents" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Open incidents · {openIncidents.length}</h2>
        {openIncidents.length === 0 ? (
          <p className="m-0 opacity-80">No open incidents right now. The board is quiet — the ledger stays open.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {openIncidents.map((inc) => {
              const cov = incidentCoverage(inc.id, deployments, teams);
              return (
                <MeyCard key={inc.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold tracking-widest">{inc.code}</span>
                    <StatusTag status={inc.status} />
                    <OriginTag origin={inc.origin} />
                    <span className="text-sm opacity-70">{inc.area_name}</span>
                  </div>
                  <h3 className="mb-1 mt-2 text-lg font-bold">{inc.title}</h3>
                  <p className="m-0 text-sm opacity-85">{inc.summary}</p>
                  <p className="mb-0 mt-2 text-sm">
                    <strong>On the ground:</strong>{" "}
                    {cov.live > 0
                      ? `${cov.team_names.join(", ")} — capacity ${cov.capacity} people`
                      : "no team deployed yet"}
                  </p>
                </MeyCard>
              );
            })}
          </div>
        )}
        <p className="m-0">
          <Link href="/incidents" className="underline underline-offset-4">Full incident board</Link>
          {" · "}
          <Link href="/dashboard" className="underline underline-offset-4">Coordinator ops</Link>
        </p>
      </section>

      <section aria-label="Live deployments" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Live deployments · {liveRows.length}</h2>
        {liveRows.length === 0 ? (
          <p className="m-0 opacity-80">No teams are en route or on site right now.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {liveRows.map((r) => (
              <MeyCard key={r.id}>
                <p className="m-0 font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase opacity-70">
                  {r.incident_code} · {r.status}
                </p>
                <h3 className="mb-1 mt-1 text-lg font-bold">{r.team_name}</h3>
                <p className="m-0 text-sm opacity-85">
                  {r.role_label || r.incident_title} — funded {formatRand(r.funded_cents)}, spent{" "}
                  {formatRand(r.spent_cents)} of it so far.
                </p>
              </MeyCard>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Shelter position" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">
          Shelter beds · {formatNumber(bedsUsed)} used of {formatNumber(bedsTotal)}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {shelters.map((s) => (
            <MeyCard key={s.id}>
              <h3 className="mb-1 mt-0 text-base font-bold">{s.name}</h3>
              <p className="m-0 text-sm opacity-80">
                {s.area_name} · {formatNumber(s.occupied_beds)}/{formatNumber(s.capacity_beds)} beds
              </p>
              <p className="mb-0 mt-1 text-sm opacity-75">{s.facilities}</p>
            </MeyCard>
          ))}
        </div>
        <p className="m-0 text-sm opacity-75">
          Latest recorded spend {expenditures[0] ? `${expenditures[0].receipt_ref} on ${formatDateShort(expenditures[0].spent_at)}` : "—"} ·
          every movement is derived from append-only records, never a hand-kept counter.
        </p>
      </section>
    </main>
  );
}
