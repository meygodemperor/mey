import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import {
  deploymentRows,
  incidentCoverage,
  loadDeployments,
  loadExpenditures,
  loadFunding,
  loadIncidents,
  loadTeams,
  requireSeatPage,
} from "@/lib/server-data";
import { formatDateShort, formatRand } from "@/lib/format";
import { AvailabilityTag, DeploymentTag } from "@/components/tags";
import { AssignForm, AvailabilitySelect, DeploymentStatusButton, TeamCreateForm } from "@/components/deploy";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Teams and deployments",
  description: "Response teams, skills, availability and assignments with derived incident coverage.",
  alternates: { canonical: "/deployments" },
  robots: { index: false, follow: true },
};

export default async function DeploymentsPage() {
  const { client, profile } = await requireSeatPage();
  const [teams, incidents, deployments, funding, expenditures] = await Promise.all([
    loadTeams(client),
    loadIncidents(client),
    loadDeployments(client),
    loadFunding(client),
    loadExpenditures(client),
  ]);
  const rows = deploymentRows(deployments, teams, incidents, funding, expenditures);
  const isCoordinator = profile.role === "coordinator";
  const liveIncidents = incidents.filter((i) => i.status === "active" || i.status === "triaged");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <RealtimeRefresh tables={["meysaviour_teams", "meysaviour_deployments"]} />
      <MeyPageHeader
        kicker={`Teams seat · ${profile.display_name || "seat"} (${profile.role})`}
        title="Teams & deployments"
        description={
          <p>
            Skills and availability on one board; assignments carry a team to exactly one live
            incident at a time. Coverage per incident derives from live deployments — no staffing
            number is typed twice.
          </p>
        }
      />

      <section aria-label="Teams" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Response teams · {teams.length}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {teams.map((t) => {
            const live = deployments.find(
              (d) => d.team_id === t.id && (d.status === "enroute" || d.status === "onsite"),
            );
            const inc = live ? incidents.find((i) => i.id === live.incident_id) : undefined;
            const canEdit = isCoordinator || profile.team_id === t.id;
            return (
              <MeyCard key={t.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="m-0 text-lg font-bold">{t.name}</h3>
                  <AvailabilityTag value={t.availability} />
                </div>
                <p className="m-0 mt-1 text-sm opacity-85">
                  {t.base_area} · capacity {t.capacity_people} people · lead {t.lead_name || "—"}
                </p>
                <p className="m-0 mt-1 text-sm">
                  <strong>Skills:</strong> {t.skills.length ? t.skills.join(", ") : "general response"}
                </p>
                {t.notes ? <p className="m-0 mt-1 text-sm opacity-85">{t.notes}</p> : null}
                <p className="m-0 mt-2 text-sm">
                  <strong>Now:</strong>{" "}
                  {live && inc ? `${live.role_label || inc.title} (${inc.code}, ${live.status})` : "not deployed"}
                </p>
                <div className="mt-3">
                  <AvailabilitySelect team={t} canEdit={canEdit} />
                </div>
              </MeyCard>
            );
          })}
        </div>
      </section>

      <section aria-label="Coverage" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Coverage by incident</h2>
        {liveIncidents.length === 0 ? (
          <p className="m-0 opacity-80">No triaged or active incidents need coverage right now.</p>
        ) : (
          <div className="grid gap-3">
            {liveIncidents.map((inc) => {
              const cov = incidentCoverage(inc.id, deployments, teams);
              return (
                <MeyCard key={inc.id}>
                  <p className="m-0 font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase opacity-70">
                    {inc.code} · {inc.status}
                  </p>
                  <h3 className="mb-1 mt-1 text-base font-bold">{inc.title}</h3>
                  <p className="m-0 text-sm">
                    {cov.live > 0
                      ? `${cov.team_names.join(", ")} — ${cov.live} live team${cov.live === 1 ? "" : "s"}, capacity ${cov.capacity} people`
                      : "No team deployed — this incident is uncovered."}
                  </p>
                  {inc.needs_summary ? <p className="mb-0 mt-1 text-sm opacity-85">Needed: {inc.needs_summary}</p> : null}
                </MeyCard>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label="Deployments" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Deployments · {rows.length}</h2>
        <div className="grid gap-4">
          {rows.map((r) => (
            <MeyCard key={r.id}>
              <div className="flex flex-wrap items-center gap-2">
                <DeploymentTag status={r.status} />
                <span className="font-mono text-xs font-bold tracking-widest">{r.incident_code}</span>
                <span className="text-sm font-bold">{r.team_name}</span>
              </div>
              <p className="m-0 mt-1 text-sm opacity-85">
                {r.role_label || r.incident_title} · deployed {formatDateShort(r.deployed_at)}
                {r.returns_at ? ` · returned ${formatDateShort(r.returns_at)}` : ""}
              </p>
              <p className="m-0 mt-1 text-sm">
                Funded <strong>{formatRand(r.funded_cents)}</strong> · spent <strong>{formatRand(r.spent_cents)}</strong> ·
                with team <strong>{formatRand(r.funded_cents - r.spent_cents)}</strong>
              </p>
              {(r.status === "enroute" || r.status === "onsite") && (isCoordinator || profile.team_id === r.team_id) ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.status === "enroute" ? (
                    <DeploymentStatusButton id={r.id} to="onsite" label="Mark on site" />
                  ) : null}
                  <DeploymentStatusButton id={r.id} to="complete" label="Mark complete" />
                  <DeploymentStatusButton id={r.id} to="cancelled" label="Cancel" />
                </div>
              ) : null}
            </MeyCard>
          ))}
          {rows.length === 0 ? <p className="m-0 opacity-80">No deployments yet.</p> : null}
        </div>
      </section>

      {isCoordinator ? (
        <>
          <section aria-label="Assign a team" className="grid gap-4">
            <h2 className="m-0 text-xl font-bold">Assign a team</h2>
            <MeyCard><AssignForm teams={teams} incidents={incidents} /></MeyCard>
          </section>
          <section aria-label="Register a team" className="grid gap-4">
            <h2 className="m-0 text-xl font-bold">Register a team</h2>
            <MeyCard><TeamCreateForm /></MeyCard>
          </section>
        </>
      ) : null}
    </main>
  );
}
