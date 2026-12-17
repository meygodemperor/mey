import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import {
  incidentCoverage,
  loadDeployments,
  loadIncidents,
  loadTeams,
  requireSeatPage,
} from "@/lib/server-data";
import { formatDateShort, formatNumber } from "@/lib/format";
import { OriginTag, SeverityDots, StatusTag } from "@/components/tags";
import { CreateIncidentForm, StatusAdvance } from "@/components/ops";
import { AvailabilitySelect } from "@/components/deploy";
import SeatTabs from "@/components/SeatTabs";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Ops — triage",
  description: "Coordinator triage queue for MeySaviour incidents.",
  alternates: { canonical: "/dashboard/triage" },
  robots: { index: false, follow: true },
};

export default async function DashboardPage() {
  const { client, profile } = await requireSeatPage();
  const [incidents, teams, deployments] = await Promise.all([
    loadIncidents(client),
    loadTeams(client),
    loadDeployments(client),
  ]);
  const isCoordinator = profile.role === "coordinator";
  const queue = incidents.filter((i) => i.status === "reported" || i.status === "triaged");
  const myTeam = profile.team_id ? teams.find((t) => t.id === profile.team_id) : undefined;
  const myDeployments = profile.team_id
    ? deployments.filter((d) => d.team_id === profile.team_id)
    : [];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <RealtimeRefresh tables={["meysaviour_incidents", "meysaviour_deployments", "meysaviour_teams"]} />
      <SeatTabs />
      <MeyPageHeader
        kicker={`Ops seat · ${profile.display_name || "seat"} (${profile.role})`}
        title="Triage"
        description={
          <p>
            {isCoordinator
              ? "New reports land here first. Confirm the need, move the incident along, then assign teams from the Teams board."
              : "Your responder seat: set your team's availability and track your live deployments. Triage decisions stay with coordinators."}
          </p>
        }
      />

      {!isCoordinator && myTeam ? (
        <MeyCard>
          <h2 className="mb-1 mt-0 text-lg font-bold">Your team — {myTeam.name}</h2>
          <p className="m-0 text-sm opacity-85">
            {myTeam.base_area} · capacity {myTeam.capacity_people} people · skills: {myTeam.skills.join(", ") || "—"}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold">Availability:</span>
            <AvailabilitySelect team={myTeam} canEdit />
          </div>
          {myDeployments.length ? (
            <ul className="m-0 mt-3 list-none p-0 text-sm">
              {myDeployments.map((d) => {
                const inc = incidents.find((i) => i.id === d.incident_id);
                return (
                  <li key={d.id} className="border-t py-2 first:border-t-0" style={{ borderColor: "var(--mey-line)" }}>
                    <strong>{d.role_label || inc?.title || "Deployment"}</strong> — {d.status}
                    {inc ? ` · ${inc.code}` : ""}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mb-0 mt-2 text-sm opacity-80">No deployments for your team yet.</p>
          )}
        </MeyCard>
      ) : null}

      <section aria-label="Triage queue" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">
          Needs a decision · {queue.length}
        </h2>
        {queue.length === 0 ? (
          <p className="m-0 opacity-80">Queue clear. New public reports and accepted GDACS candidates will appear here.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {queue.map((inc) => {
              const cov = incidentCoverage(inc.id, deployments, teams);
              return (
                <MeyCard key={inc.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold tracking-widest">{inc.code}</span>
                    <StatusTag status={inc.status} />
                    <OriginTag origin={inc.origin} />
                    <SeverityDots level={inc.severity} />
                  </div>
                  <h3 className="mb-1 mt-2 text-lg font-bold">{inc.title}</h3>
                  <p className="m-0 text-sm opacity-85">{inc.summary}</p>
                  {inc.needs_summary ? (
                    <p className="m-0 mt-2 text-sm"><strong>Needed:</strong> {inc.needs_summary}</p>
                  ) : null}
                  <p className="m-0 mt-2 text-sm opacity-80">
                    {inc.area_name} · {formatNumber(inc.people_affected)} people · {formatDateShort(inc.created_at)} ·
                    via {inc.source}
                    {inc.reporter_label ? ` (${inc.reporter_label})` : ""} · coverage:{" "}
                    {cov.live > 0 ? cov.team_names.join(", ") : "none yet"}
                  </p>
                  {isCoordinator ? (
                    <div className="mt-3">
                      <StatusAdvance incident={inc} />
                    </div>
                  ) : null}
                </MeyCard>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label="All incidents" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">All incidents · {incidents.length}</h2>
        <div className="grid gap-3">
          {incidents.map((inc) => {
            const cov = incidentCoverage(inc.id, deployments, teams);
            return (
              <MeyCard key={inc.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold tracking-widest">{inc.code}</span>
                  <StatusTag status={inc.status} />
                  <OriginTag origin={inc.origin} />
                  <SeverityDots level={inc.severity} />
                  <span className="text-sm font-bold">{inc.title}</span>
                </div>
                <p className="m-0 mt-1 text-sm opacity-85">
                  {inc.area_name} · {formatNumber(inc.people_affected)} people · coverage:{" "}
                  {cov.live > 0 ? `${cov.team_names.join(", ")} (capacity ${cov.capacity})` : "none live"}
                </p>
                {isCoordinator ? (
                  <div className="mt-2">
                    <StatusAdvance incident={inc} />
                  </div>
                ) : null}
              </MeyCard>
            );
          })}
        </div>
      </section>

      {isCoordinator ? (
        <section aria-label="Open an incident" className="grid gap-4">
          <h2 className="m-0 text-xl font-bold">Open an incident directly</h2>
          <MeyCard><CreateIncidentForm /></MeyCard>
        </section>
      ) : null}
    </main>
  );
}
