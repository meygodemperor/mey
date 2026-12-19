import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { getSquads } from "@/lib/server-data";
import { sessionHero } from "@/lib/session";
import SquadJoinButton from "@/components/SquadButtons";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Call — Squads",
  description: "Squad crews for campaign deeds. Join once and it persists.",
  alternates: { canonical: "/call" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16";

export default async function CallPage() {
  const session = await sessionHero();
  if (!session) redirect("/login?next=%2Fcall");
  const squads = await getSquads();

  return (
    <section className={SECTION}>
      <RealtimeRefresh tables={["meyhero_squad_signups"]} />
      <MeyPageHeader
        align="left"
        kicker="💨 Air seat"
        title="Call — squads for the work"
        description={
          <p>
            Squads are campaign crews: join once and the signup persists. Deeds logged with a
            squad move faster — more neighbours on the ground to attest.
          </p>
        }
      />
      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {squads.map((s) => (
          <MeyCard key={s.id} className="flex h-full flex-col p-6 text-left">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--mey-warning)" }}>
              {s.campaignTitle || "Open squad"}
            </p>
            <h2 className="mb-2 mt-1 text-lg font-bold" style={{ color: "var(--mey-text)" }}>
              {s.name}
            </h2>
            <p className="mb-4 flex-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {s.brief}
            </p>
            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
                {s.members.length} on the crew
              </p>
              {s.members.length > 0 ? (
                <ul className="flex flex-col gap-1">
                  {s.members.map((m) => (
                    <li key={m.id} className="flex items-center gap-2 text-sm" style={{ color: "var(--mey-text)" }}>
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                        style={{ background: "color-mix(in srgb, var(--mey-accent) 22%, transparent)" }}
                        aria-hidden="true"
                      >
                        {m.display_name.charAt(0)}
                      </span>
                      <span className="truncate">
                        {m.display_name}
                        <span style={{ color: "var(--mey-text-muted)" }}> · {m.path}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  No one has joined yet — first boots on ground.
                </p>
              )}
            </div>
            <SquadJoinButton squadId={s.id} joined={s.iJoined} />
          </MeyCard>
        ))}
        {squads.length === 0 && (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No squads yet — campaigns seed them.
          </p>
        )}
      </div>
    </section>
  );
}
