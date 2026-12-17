import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { loadCandidates, requireSeatPage } from "@/lib/server-data";
import { formatDateShort } from "@/lib/format";
import { AlertTag } from "@/components/tags";
import { GdacsDecide, GdacsSyncButton } from "@/components/ops";
import SeatTabs from "@/components/SeatTabs";

export const metadata: Metadata = {
  title: "Ops — GDACS candidates",
  description: "GDACS CAP alerts awaiting coordinator acceptance before they become MeySaviour incidents.",
  alternates: { canonical: "/dashboard/gdacs" },
  robots: { index: false, follow: true },
};

export default async function GdacsPage() {
  const { client, profile } = await requireSeatPage();
  const candidates = await loadCandidates(client);
  const pending = candidates.filter((c) => c.status === "pending");
  const decided = candidates.filter((c) => c.status !== "pending");
  const isCoordinator = profile.role === "coordinator";

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <SeatTabs />
      <MeyPageHeader
        kicker="External feed · GDACS CAP (CC BY 4.0)"
        title="GDACS candidates"
        description={
          <p>
            The Global Disaster Alert feed, parsed into candidates. Nothing here is a MeySaviour
            incident until a coordinator accepts it — acceptance opens a triaged incident with the
            GDACS reference kept on the record.
          </p>
        }
      />

      {isCoordinator ? (
        <div>
          <GdacsSyncButton />
        </div>
      ) : (
        <p className="m-0 text-sm opacity-80">Coordinators pull and decide the feed; responder seats watch the outcome on the board.</p>
      )}

      <section aria-label="Pending candidates" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Awaiting a decision · {pending.length}</h2>
        {pending.length === 0 ? (
          <p className="m-0 opacity-80">No candidates waiting. Pull the feed to check for new alerts.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {pending.map((c) => (
              <MeyCard key={c.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTag level={c.alert_level} />
                  <span className="font-mono text-xs tracking-widest opacity-70">{c.event_type}</span>
                </div>
                <h3 className="mb-1 mt-2 text-base font-bold">{c.title || "Untitled alert"}</h3>
                {c.description ? <p className="m-0 text-sm opacity-85">{c.description}</p> : null}
                <p className="m-0 mt-2 font-mono text-xs opacity-70">
                  {c.area_name || c.country}
                  {c.lat !== null && c.lng !== null ? ` · ${Number(c.lat).toFixed(2)}, ${Number(c.lng).toFixed(2)}` : ""}
                  {c.event_at ? ` · ${formatDateShort(c.event_at)}` : ""}
                </p>
                {c.link ? (
                  <p className="m-0 mt-1 text-sm">
                    <a href={c.link} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                      GDACS report
                    </a>{" "}
                    <span className="font-mono text-xs opacity-60">{c.guid}</span>
                  </p>
                ) : null}
                {isCoordinator ? (
                  <div className="mt-3">
                    <GdacsDecide id={c.id} />
                  </div>
                ) : null}
              </MeyCard>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Decided candidates" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Decided · {decided.length}</h2>
        {decided.length === 0 ? (
          <p className="m-0 opacity-80">No decisions recorded yet.</p>
        ) : (
          <div className="grid gap-3">
            {decided.map((c) => (
              <MeyCard key={c.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTag level={c.alert_level} />
                  <span className="font-mono text-xs font-bold tracking-widest uppercase">{c.status}</span>
                  <span className="text-sm font-bold">{c.title}</span>
                </div>
                <p className="mb-0 mt-1 font-mono text-xs opacity-70">
                  {c.guid} · {c.area_name || c.country}
                  {c.accepted_incident_id ? " · linked incident on the board" : ""}
                </p>
              </MeyCard>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
