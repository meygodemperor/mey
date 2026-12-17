import type { Metadata } from "next";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import {
  incidentCoverage,
  loadDeployments,
  loadIncidents,
  loadReviews,
  loadTeams,
} from "@/lib/server-data";
import { INCIDENT_STATUSES, type IncidentStatus } from "@/lib/board-types";
import { formatDateShort, formatNumber } from "@/lib/format";
import { OriginTag, SeverityDots, StatusTag } from "@/components/tags";
import WeatherCard from "@/components/WeatherCard";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Incident board",
  description: "Every MeySaviour incident, its status, coverage and weather — updated live as coordinators move.",
  alternates: { canonical: "/incidents" },
};

export default async function IncidentsPage() {
  const client = await createServerSupabaseClient();
  const [incidents, teams, deployments, reviews] = await Promise.all([
    loadIncidents(client),
    loadTeams(client),
    loadDeployments(client),
    loadReviews(client),
  ]);
  const byStatus = new Map<IncidentStatus, typeof incidents>();
  for (const s of INCIDENT_STATUSES) byStatus.set(s, []);
  for (const inc of incidents) byStatus.get(inc.status)?.push(inc);
  let weatherCards = 0;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <RealtimeRefresh tables={["meysaviour_incidents", "meysaviour_deployments", "meysaviour_teams"]} />
      <MeyPageHeader
        kicker="Public board"
        title="Incidents"
        description={
          <p>
            Reports land at <strong>reported</strong>, coordinators triage them in the open, teams
            deploy, and the incident closes only when the work is done. This board refreshes itself
            as statuses move.
          </p>
        }
      />
      <div>
        <MeyButton href="/report">Report an incident</MeyButton>
      </div>

      {INCIDENT_STATUSES.map((status) => {
        const list = byStatus.get(status) ?? [];
        return (
          <section key={status} aria-label={`Incidents ${status}`} className="grid gap-4">
            <h2 className="m-0 flex items-center gap-3 text-xl font-bold capitalize">
              {status} <StatusTag status={status} />
              <span className="text-sm font-normal opacity-70">{list.length}</span>
            </h2>
            {list.length === 0 ? (
              <p className="m-0 opacity-75">Nothing at {status}.</p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {list.map((inc) => {
                  const cov = incidentCoverage(inc.id, deployments, teams);
                  const incReviews = reviews.filter((r) => r.incident_id === inc.id);
                  const showWeather = inc.lat !== null && inc.lng !== null && weatherCards < 3;
                  if (showWeather) weatherCards += 1;
                  return (
                    <MeyCard key={inc.id}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold tracking-widest">{inc.code}</span>
                        <OriginTag origin={inc.origin} />
                        <SeverityDots level={inc.severity} />
                        <span className="text-sm opacity-70">
                          {inc.kind} · {inc.area_name || "area unconfirmed"}
                        </span>
                      </div>
                      <h3 className="mb-1 mt-2 text-lg font-bold">{inc.title}</h3>
                      {inc.summary ? <p className="m-0 text-sm opacity-85">{inc.summary}</p> : null}
                      {inc.needs_summary ? (
                        <p className="m-0 mt-2 text-sm">
                          <strong>Needed:</strong> {inc.needs_summary}
                        </p>
                      ) : null}
                      <p className="m-0 mt-2 text-sm opacity-85">
                        People affected: {formatNumber(inc.people_affected)} · reported{" "}
                        {formatDateShort(inc.created_at)} · via {inc.source}
                        {inc.reporter_label ? ` (${inc.reporter_label})` : ""}
                      </p>
                      <p className="mb-0 mt-2 text-sm">
                        <strong>Coverage:</strong>{" "}
                        {cov.live > 0
                          ? `${cov.team_names.join(", ")} — ${cov.live} team${cov.live === 1 ? "" : "s"}, capacity ${cov.capacity} people`
                          : "no live deployment yet"}
                      </p>
                      {incReviews.map((r) => (
                        <p key={r.id} className="m-0 mt-2 text-sm opacity-85">
                          <strong>After-action ({r.effectiveness}/5)</strong> — {r.summary}
                        </p>
                      ))}
                      {showWeather ? (
                        <div className="mt-3">
                          <WeatherCard lat={Number(inc.lat)} lng={Number(inc.lng)} area={inc.area_name || inc.title} />
                        </div>
                      ) : null}
                    </MeyCard>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
